import pymupdf
import pytest

from app.services.pdf_inspection import (
    EncryptedPDFError,
    InvalidPDFError,
    PDFPageLimitError,
    inspect_pdf,
)


def make_pdf(page_count: int = 1) -> bytes:
    document = pymupdf.open()
    for index in range(page_count):
        page = document.new_page(width=612, height=792)
        page.insert_text((72, 72), f"PaperMind test page {index + 1}")
    document.set_metadata({"title": "Sample PDF", "author": "PaperMind"})
    content = document.tobytes()
    document.close()
    return content


def test_inspect_pdf_returns_metadata_dimensions_and_text_stats() -> None:
    result = inspect_pdf(make_pdf(), "sample.pdf", max_pages=10)

    assert result.file_name == "sample.pdf"
    assert result.page_count == 1
    assert result.pdf_version is not None
    assert result.metadata.title == "Sample PDF"
    assert result.metadata.author == "PaperMind"
    assert result.pages[0].orientation == "portrait"
    assert result.pages[0].width == pytest.approx(612)
    assert result.statistics.total_words == 4


def test_inspect_pdf_rejects_invalid_content() -> None:
    with pytest.raises(InvalidPDFError):
        inspect_pdf(b"not a PDF", "invalid.pdf", max_pages=10)


def test_inspect_pdf_rejects_documents_over_page_limit() -> None:
    with pytest.raises(PDFPageLimitError):
        inspect_pdf(make_pdf(page_count=2), "large.pdf", max_pages=1)


def test_inspect_pdf_rejects_password_protected_documents() -> None:
    document = pymupdf.open()
    document.new_page()
    content = document.tobytes(
        encryption=pymupdf.PDF_ENCRYPT_AES_256,
        owner_pw="owner",
        user_pw="secret",
    )
    document.close()

    with pytest.raises(EncryptedPDFError):
        inspect_pdf(content, "encrypted.pdf", max_pages=10)
