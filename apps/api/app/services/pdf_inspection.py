import re
from typing import Any

import pymupdf

from app.schemas import (
    DocumentStatistics,
    PageSummary,
    PDFInspectionResponse,
    PDFMetadata,
)


class PDFInspectionError(ValueError):
    """Base exception for PDFs that cannot be inspected."""


class InvalidPDFError(PDFInspectionError):
    """The uploaded content is not a readable PDF."""


class EncryptedPDFError(PDFInspectionError):
    """The PDF requires a password."""


class PDFPageLimitError(PDFInspectionError):
    """The PDF exceeds the configured page limit."""


def _clean_metadata(value: Any) -> str | None:
    return value if isinstance(value, str) and value else None


def inspect_pdf(
    content: bytes,
    file_name: str,
    max_pages: int,
) -> PDFInspectionResponse:
    try:
        document = pymupdf.open(stream=content, filetype="pdf")
    except (pymupdf.FileDataError, pymupdf.EmptyFileError, ValueError) as exc:
        raise InvalidPDFError("The uploaded file is not a valid PDF.") from exc

    try:
        if document.is_encrypted:
            raise EncryptedPDFError("Password-protected PDFs are not supported yet.")

        page_count = document.page_count
        if page_count > max_pages:
            raise PDFPageLimitError(
                f"The PDF has {page_count} pages; the limit is {max_pages}."
            )

        raw_metadata = document.metadata or {}
        pages: list[PageSummary] = []
        total_characters = 0
        total_words = 0
        total_lines = 0
        total_images = 0
        total_links = 0
        total_annotations = 0

        for index in range(page_count):
            page = document.load_page(index)
            rectangle = page.rect
            width = float(rectangle.width)
            height = float(rectangle.height)
            text = page.get_text("text")

            pages.append(
                PageSummary(
                    page_number=index + 1,
                    width=width,
                    height=height,
                    orientation=(
                        "landscape"
                        if width > height
                        else "portrait"
                        if height > width
                        else "square"
                    ),
                    rotation=page.rotation,
                )
            )
            total_characters += len(text)
            total_words += len(text.split())
            total_lines += len(text.splitlines())
            total_images += len(page.get_images(full=True))
            total_links += len(page.get_links())
            annotations = page.annots()
            total_annotations += sum(1 for _ in annotations) if annotations else 0

        version_match = re.search(rb"%PDF-(\d\.\d)", content[:1024])
        pdf_version = (
            version_match.group(1).decode("ascii")
            if version_match
            else None
        )

        return PDFInspectionResponse(
            file_name=file_name,
            file_size=len(content),
            pdf_version=pdf_version,
            page_count=page_count,
            metadata=PDFMetadata(
                title=_clean_metadata(raw_metadata.get("title")),
                author=_clean_metadata(raw_metadata.get("author")),
                subject=_clean_metadata(raw_metadata.get("subject")),
                keywords=_clean_metadata(raw_metadata.get("keywords")),
                creator=_clean_metadata(raw_metadata.get("creator")),
                producer=_clean_metadata(raw_metadata.get("producer")),
                creation_date=_clean_metadata(raw_metadata.get("creationDate")),
                modification_date=_clean_metadata(raw_metadata.get("modDate")),
            ),
            pages=pages,
            statistics=DocumentStatistics(
                total_characters=total_characters,
                total_words=total_words,
                total_lines=total_lines,
                total_images=total_images,
                total_links=total_links,
                total_annotations=total_annotations,
            ),
        )
    finally:
        document.close()
