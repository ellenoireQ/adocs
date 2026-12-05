import re
from typing import Any

import pymupdf

from app.schemas import (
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
        )
    finally:
        document.close()
