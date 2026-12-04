import pymupdf

from app.services.pdf_inspection import (
    EncryptedPDFError,
    InvalidPDFError,
    PDFPageLimitError,
)

COMPRESSION_PROFILES = {
    "balanced": {
        "dpi_threshold": 200,
        "dpi_target": 150,
        "quality": 75,
    },
    "strong": {
        "dpi_threshold": 150,
        "dpi_target": 110,
        "quality": 55,
    },
}


def compress_pdf(
    content: bytes,
    profile: str,
    max_pages: int,
) -> bytes:
    if profile not in COMPRESSION_PROFILES:
        raise ValueError("Unsupported PDF compression profile.")

    try:
        document = pymupdf.open(stream=content, filetype="pdf")
    except (pymupdf.FileDataError, pymupdf.EmptyFileError, ValueError) as exc:
        raise InvalidPDFError("The uploaded file is not a valid PDF.") from exc

    try:
        if document.is_encrypted:
            raise EncryptedPDFError("Password-protected PDFs are not supported yet.")

        if document.page_count > max_pages:
            raise PDFPageLimitError(
                f"The PDF has {document.page_count} pages; the limit is {max_pages}."
            )

        document.rewrite_images(**COMPRESSION_PROFILES[profile])
        return document.tobytes(
            garbage=4,
            deflate=True,
            deflate_images=True,
            deflate_fonts=True,
            use_objstms=1,
        )
    finally:
        document.close()
