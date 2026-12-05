import pymupdf

from app.services.pdf_inspection import (
    EncryptedPDFError,
    InvalidPDFError,
    PDFPageLimitError,
)

MIN_FONT_SIZE = 6.0


class TextEditError(ValueError):
    pass


def _rgb_from_int(value: int) -> tuple[float, float, float]:
    return (
        ((value >> 16) & 0xFF) / 255,
        ((value >> 8) & 0xFF) / 255,
        (value & 0xFF) / 255,
    )


def _find_span(page: pymupdf.Page, needle: str) -> dict | None:
    for block in page.get_text("dict")["blocks"]:
        for line in block.get("lines", []):
            for span in line["spans"]:
                if needle in span["text"]:
                    return span
    return None


def replace_text_span(
    content: bytes,
    page_number: int,
    find_text: str,
    new_text: str,
    max_pages: int,
) -> tuple[bytes, bool]:
    """Replace the first span containing find_text on a page.

    The original span is removed permanently (redaction), images are kept,
    and new_text is drawn in the same box. Returns (pdf_bytes, fits) where
    fits is False if the text still overflows at the minimum font size.
    """
    if not find_text:
        raise TextEditError("Text to find must not be empty.")

    try:
        document = pymupdf.open(stream=content, filetype="pdf")
    except (pymupdf.FileDataError, pymupdf.EmptyFileError, ValueError) as exc:
        raise InvalidPDFError("The uploaded file is not a valid PDF.") from exc

    try:
        if document.is_encrypted:
            raise EncryptedPDFError("Password-protected PDFs are not supported yet.")
        if document.page_count > max_pages:
            raise PDFPageLimitError("The PDF has too many pages.")
        if not 1 <= page_number <= document.page_count:
            raise TextEditError("Page number is out of range.")

        page = document[page_number - 1]
        span = _find_span(page, find_text)
        if span is None:
            raise TextEditError("Text was not found on this page.")

        x0, y0, x1, y1 = span["bbox"]
        origin = span["origin"]
        width = x1 - x0
        color = _rgb_from_int(span["color"])

        page.add_redact_annot(
            pymupdf.Rect(x0 - 0.5, y0 - 0.5, x1 + 0.5, y1 + 0.5), fill=None
        )
        page.apply_redactions(images=pymupdf.PDF_REDACT_IMAGE_NONE)

        font_size = span["size"]
        while (
            pymupdf.get_text_length(new_text, fontname="helv", fontsize=font_size)
            > width
            and font_size > MIN_FONT_SIZE
        ):
            font_size = max(MIN_FONT_SIZE, font_size - 0.5)

        fits = (
            pymupdf.get_text_length(new_text, fontname="helv", fontsize=font_size)
            <= width
        )
        page.insert_text(
            (origin[0], origin[1]),
            new_text,
            fontsize=font_size,
            fontname="helv",
            color=color,
        )
        return document.tobytes(garbage=3, deflate=True), fits
    finally:
        document.close()
