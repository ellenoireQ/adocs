import pymupdf

from app.services.pdf_inspection import (
    EncryptedPDFError,
    InvalidPDFError,
    PDFPageLimitError,
)
from app.services.pdf_text_edit import TextEditError


def _open(content: bytes, max_pages: int, page_number: int) -> pymupdf.Document:
    try:
        document = pymupdf.open(stream=content, filetype="pdf")
    except (pymupdf.FileDataError, pymupdf.EmptyFileError, ValueError) as exc:
        raise InvalidPDFError("The uploaded file is not a valid PDF.") from exc

    if document.is_encrypted:
        document.close()
        raise EncryptedPDFError("Password-protected PDFs are not supported yet.")
    if document.page_count > max_pages:
        document.close()
        raise PDFPageLimitError("The PDF has too many pages.")
    if not 1 <= page_number <= document.page_count:
        document.close()
        raise TextEditError("Page number is out of range.")
    return document


def list_page_images(content: bytes, page_number: int, max_pages: int) -> list[dict]:
    """Return placed images on a page in top-left point coordinates."""
    document = _open(content, max_pages, page_number)
    try:
        page = document[page_number - 1]
        page_rect = page.rect
        images = []
        for index, info in enumerate(page.get_image_info(xrefs=True)):
            x0, y0, x1, y1 = info["bbox"]
            if x1 - x0 <= 0 or y1 - y0 <= 0:
                continue
            images.append(
                {
                    "index": index,
                    "x": x0,
                    "y": y0,
                    "width": x1 - x0,
                    "height": y1 - y0,
                    "pageWidth": page_rect.width,
                    "pageHeight": page_rect.height,
                }
            )
        return images
    finally:
        document.close()


def move_page_image(
    content: bytes,
    page_number: int,
    image_index: int,
    dx: float,
    dy: float,
    max_pages: int,
) -> bytes:
    """Move one placed image by (dx, dy) points, keeping its size.

    The original placement is removed by redaction and the same image bytes
    are drawn again at the new rectangle. Other content is left untouched.
    """
    document = _open(content, max_pages, page_number)
    try:
        page = document[page_number - 1]
        infos = [
            info
            for info in page.get_image_info(xrefs=True)
            if info["bbox"][2] - info["bbox"][0] > 0
            and info["bbox"][3] - info["bbox"][1] > 0
        ]
        if not 0 <= image_index < len(infos):
            raise TextEditError("Image was not found on this page.")

        info = infos[image_index]
        xref = info.get("xref", 0)
        if not xref:
            raise TextEditError("This image cannot be moved.")

        extracted = document.extract_image(xref)
        if not extracted or not extracted.get("image"):
            raise TextEditError("This image cannot be moved.")

        source = pymupdf.Rect(info["bbox"])
        page_rect = page.rect
        target = pymupdf.Rect(source.x0 + dx, source.y0 + dy, source.x1 + dx, source.y1 + dy)
        if target.x0 < page_rect.x0 or target.y0 < page_rect.y0 or target.x1 > page_rect.x1 or target.y1 > page_rect.y1:
            raise TextEditError("The image cannot be moved outside the page.")

        page.add_redact_annot(source, fill=None)
        page.apply_redactions(images=pymupdf.PDF_REDACT_IMAGE_REMOVE)
        page.insert_image(target, stream=extracted["image"], keep_proportion=False, overlay=True)
        return document.tobytes(garbage=3, deflate=True)
    finally:
        document.close()
