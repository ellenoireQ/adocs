from io import BytesIO

import app.services.pdf_to_word as pdf_to_word_service
import pymupdf
import pytest
from docx import Document
from fastapi.testclient import TestClient

from app.main import app
from app.services.pdf_inspection import (
    EncryptedPDFError,
    InvalidPDFError,
    PDFPageLimitError,
)
from app.services.pdf_to_word import (
    NoExtractableContentError,
    OCREngineUnavailableError,
    OCRPageLimitError,
    convert_pdf_to_word,
)
from tests.test_pdf_inspection import make_pdf

client = TestClient(app)


def make_scanned_pdf() -> bytes:
    pdf_document = pymupdf.open()
    page = pdf_document.new_page()
    image = page.get_pixmap().tobytes("png")
    page.insert_image(page.rect, stream=image)
    page.insert_image(pymupdf.Rect(24, 24, 64, 64), stream=image)
    content = pdf_document.tobytes()
    pdf_document.close()
    return content


def test_convert_pdf_to_word_preserves_text_and_page_breaks() -> None:
    content = make_pdf(page_count=2)

    word_content = convert_pdf_to_word(content, "sample.pdf", max_pages=10)
    word_document = Document(BytesIO(word_content))
    paragraphs = [paragraph.text for paragraph in word_document.paragraphs]

    assert "PaperMind test page 1" in paragraphs
    assert "PaperMind test page 2" in paragraphs
    assert len(word_document.sections) == 2


def test_convert_pdf_to_word_preserves_image_size_and_page_dimensions() -> None:
    pdf_document = pymupdf.open()
    page = pdf_document.new_page(width=612, height=792)
    page.insert_text((72, 72), "Text beside an image")
    image = page.get_pixmap().tobytes("png")
    page.insert_image(pymupdf.Rect(100, 100, 200, 200), stream=image)
    content = pdf_document.tobytes()
    pdf_document.close()

    word_content = convert_pdf_to_word(content, "image.pdf", max_pages=10)
    word_document = Document(BytesIO(word_content))

    assert "Text beside an image" in "\n".join(
        paragraph.text for paragraph in word_document.paragraphs
    )
    assert len(word_document.inline_shapes) == 1
    assert word_document.sections[0].page_width.pt == pytest.approx(612)
    assert word_document.sections[0].page_height.pt == pytest.approx(792)
    assert word_document.inline_shapes[0].width.pt == pytest.approx(77.27, abs=1)
    assert word_document.inline_shapes[0].height.pt == pytest.approx(100)


def test_convert_pdf_to_word_ocr_extracts_editable_text_from_scanned_page(
    monkeypatch,
) -> None:
    monkeypatch.setattr(pdf_to_word_service.shutil, "which", lambda _: "tesseract")
    monkeypatch.setattr(
        pdf_to_word_service,
        "_get_ocr_blocks",
        lambda _page: [
            {
                "type": 0,
                "bbox": (72, 72, 200, 90),
                "lines": [
                    {
                        "spans": [
                            {
                                "text": "Scanned text",
                                "font": "GlyphLessFont",
                                "size": 12,
                                "flags": 0,
                            }
                        ]
                    }
                ],
            }
        ],
    )

    word_content = convert_pdf_to_word(
        make_scanned_pdf(),
        "scan.pdf",
        max_pages=10,
    )
    word_document = Document(BytesIO(word_content))

    assert "Scanned text" in "\n".join(
        paragraph.text for paragraph in word_document.paragraphs
    )
    assert len(word_document.inline_shapes) == 1


def test_convert_pdf_to_word_rejects_scanned_pages_without_tesseract(
    monkeypatch,
) -> None:
    monkeypatch.setattr(pdf_to_word_service.shutil, "which", lambda _: None)

    with pytest.raises(OCREngineUnavailableError, match="Tesseract OCR"):
        convert_pdf_to_word(make_scanned_pdf(), "scan.pdf", max_pages=10)


def test_convert_pdf_to_word_limits_scanned_pages(monkeypatch) -> None:
    monkeypatch.setattr(pdf_to_word_service, "MAX_OCR_PAGES", 0)

    with pytest.raises(OCRPageLimitError, match="scanned pages can be OCR-processed"):
        convert_pdf_to_word(make_scanned_pdf(), "scan.pdf", max_pages=10)


def test_convert_pdf_to_word_rejects_empty_pdf() -> None:
    pdf_document = pymupdf.open()
    pdf_document.new_page()
    content = pdf_document.tobytes()
    pdf_document.close()

    with pytest.raises(NoExtractableContentError, match="no extractable text or images"):
        convert_pdf_to_word(content, "empty.pdf", max_pages=10)


def test_convert_pdf_to_word_rejects_invalid_encrypted_and_oversized_pdfs() -> None:
    with pytest.raises(InvalidPDFError):
        convert_pdf_to_word(b"not a PDF", "invalid.pdf", max_pages=10)

    encrypted_document = pymupdf.open()
    encrypted_document.new_page()
    encrypted_content = encrypted_document.tobytes(
        encryption=pymupdf.PDF_ENCRYPT_AES_256,
        owner_pw="owner",
        user_pw="secret",
    )
    encrypted_document.close()
    with pytest.raises(EncryptedPDFError):
        convert_pdf_to_word(encrypted_content, "encrypted.pdf", max_pages=10)

    with pytest.raises(PDFPageLimitError):
        convert_pdf_to_word(make_pdf(page_count=2), "large.pdf", max_pages=1)


def test_convert_endpoint_returns_downloadable_word_document() -> None:
    response = client.post(
        "/api/v1/pdf/convert-to-word",
        files={"file": ("sample.pdf", make_pdf(), "application/pdf")},
    )

    assert response.status_code == 200
    assert response.headers["content-type"].startswith(
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
    )
    assert 'filename="sample_converted.docx"' in response.headers["content-disposition"]
    word_document = Document(BytesIO(response.content))
    assert "PaperMind test page 1" in "\n".join(
        paragraph.text for paragraph in word_document.paragraphs
    )


def test_convert_endpoint_rejects_non_pdf_and_empty_files() -> None:
    invalid_type_response = client.post(
        "/api/v1/pdf/convert-to-word",
        files={"file": ("sample.txt", b"not a PDF", "text/plain")},
    )
    assert invalid_type_response.status_code == 415

    pdf_document = pymupdf.open()
    pdf_document.new_page()
    empty_text_pdf = pdf_document.tobytes()
    pdf_document.close()
    scanned_response = client.post(
        "/api/v1/pdf/convert-to-word",
        files={"file": ("scan.pdf", empty_text_pdf, "application/pdf")},
    )
    assert scanned_response.status_code == 422
    assert "no extractable text or images" in scanned_response.json()["detail"]


def test_convert_endpoint_reports_missing_ocr_engine(monkeypatch) -> None:
    monkeypatch.setattr(pdf_to_word_service.shutil, "which", lambda _: None)

    response = client.post(
        "/api/v1/pdf/convert-to-word",
        files={"file": ("scan.pdf", make_scanned_pdf(), "application/pdf")},
    )

    assert response.status_code == 503
    assert "Tesseract OCR" in response.json()["detail"]
