import random

import pymupdf
import pytest
from fastapi.testclient import TestClient

from app.main import app
from app.services.pdf_compression import compress_pdf

client = TestClient(app)


def make_image_pdf() -> bytes:
    document = pymupdf.open()
    page = document.new_page(width=216, height=288)
    page.insert_text((20, 30), "Compression keeps searchable text.")
    samples = random.Random(42).randbytes(900 * 1200 * 3)
    image = pymupdf.Pixmap(pymupdf.csRGB, 900, 1200, samples, False)
    page.insert_image(page.rect, pixmap=image)
    content = document.tobytes()
    document.close()
    return content


def test_compress_pdf_reduces_image_size_and_preserves_page_content() -> None:
    original = make_image_pdf()

    compressed = compress_pdf(original, "balanced", max_pages=10)

    assert len(compressed) < len(original)
    with pymupdf.open(stream=compressed, filetype="pdf") as document:
        assert document.page_count == 1
        page = document.load_page(0)
        assert "Compression keeps searchable text." in page.get_text()
        assert len(page.get_images(full=True)) == 1


def test_compress_pdf_rejects_invalid_profile() -> None:
    with pytest.raises(ValueError, match="Unsupported PDF compression profile"):
        compress_pdf(b"%PDF-1.7", "unknown", max_pages=10)


def test_compress_endpoint_returns_a_downloadable_pdf() -> None:
    response = client.post(
        "/api/v1/pdf/compress",
        data={"profile": "balanced"},
        files={"file": ("sample.pdf", make_image_pdf(), "application/pdf")},
    )

    assert response.status_code == 200
    assert response.headers["content-type"] == "application/pdf"
    assert 'filename="sample_compressed.pdf"' in response.headers["content-disposition"]
    assert response.headers["x-original-size"].isdigit()
    with pymupdf.open(stream=response.content, filetype="pdf") as document:
        assert document.page_count == 1


def test_compress_endpoint_rejects_unknown_profile() -> None:
    response = client.post(
        "/api/v1/pdf/compress",
        data={"profile": "unknown"},
        files={"file": ("sample.pdf", b"%PDF-1.7", "application/pdf")},
    )

    assert response.status_code == 422
