from io import BytesIO
from pathlib import PurePosixPath

import pymupdf
from docx import Document
from docx.enum.section import WD_SECTION
from docx.shared import Pt

from app.services.pdf_inspection import (
    EncryptedPDFError,
    InvalidPDFError,
    PDFPageLimitError,
)


class NoExtractableContentError(ValueError):
    """The PDF contains no text or images that can be converted."""


def convert_pdf_to_word(
    content: bytes,
    file_name: str,
    max_pages: int,
) -> bytes:
    try:
        pdf_document = pymupdf.open(stream=content, filetype="pdf")
    except (pymupdf.FileDataError, pymupdf.EmptyFileError, ValueError) as exc:
        raise InvalidPDFError("The uploaded file is not a valid PDF.") from exc

    try:
        if pdf_document.is_encrypted:
            raise EncryptedPDFError("Password-protected PDFs are not supported yet.")

        page_count = pdf_document.page_count
        if page_count > max_pages:
            raise PDFPageLimitError(
                f"The PDF has {page_count} pages; the limit is {max_pages}."
            )

        word_document = Document()
        word_document.core_properties.title = PurePosixPath(file_name).stem
        has_content = False

        for page_index in range(page_count):
            if page_index:
                section = word_document.add_section(WD_SECTION.NEW_PAGE)
            else:
                section = word_document.sections[0]

            page = pdf_document.load_page(page_index)
            section.page_width = Pt(page.rect.width)
            section.page_height = Pt(page.rect.height)
            section.top_margin = Pt(0)
            section.bottom_margin = Pt(0)
            section.left_margin = Pt(0)
            section.right_margin = Pt(0)

            previous_bottom = 0.0
            blocks = page.get_text("dict", sort=True)["blocks"]
            for block in blocks:
                block_type = block["type"]
                if block_type not in (0, 1):
                    continue

                x0, y0, x1, y1 = block["bbox"]
                paragraph = word_document.add_paragraph()
                paragraph.paragraph_format.left_indent = Pt(max(0, x0))
                paragraph.paragraph_format.space_before = Pt(
                    max(0, y0 - previous_bottom)
                )
                paragraph.paragraph_format.space_after = Pt(0)

                if block_type == 1:
                    image = pymupdf.Pixmap(block["image"])
                    if image.colorspace is not None and image.colorspace.n > 3:
                        image = pymupdf.Pixmap(pymupdf.csRGB, image)
                    paragraph.add_run().add_picture(
                        BytesIO(image.tobytes("png")),
                        width=Pt(x1 - x0),
                        height=Pt(y1 - y0),
                    )
                else:
                    for line_index, line in enumerate(block["lines"]):
                        if line_index:
                            paragraph.add_run().add_break()

                        for span in line["spans"]:
                            run = paragraph.add_run(span["text"])
                            run.font.name = span["font"]
                            run.font.size = Pt(span["size"])
                            run.font.bold = bool(span["flags"] & 16)
                            run.font.italic = bool(span["flags"] & 2)

                has_content = True
                previous_bottom = max(previous_bottom, y1)

        if not has_content:
            raise NoExtractableContentError(
                "This PDF has no extractable text or images to convert."
            )

        output = BytesIO()
        word_document.save(output)
        return output.getvalue()
    finally:
        pdf_document.close()
