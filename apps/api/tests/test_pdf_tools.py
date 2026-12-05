import io
import zipfile

import fitz
import pytest

from app.services.pdf_tools import (
    PDFToolError,
    add_page_numbers,
    add_watermark,
    images_to_pdf,
    pdf_to_jpg,
    protect_pdf,
    unlock_pdf,
)


def make_pdf(pages: int = 2) -> bytes:
    document = fitz.open()
    for index in range(pages):
        document.new_page().insert_text((72, 72), f"Page {index + 1}")
    data = document.tobytes()
    document.close()
    return data


def test_page_numbers_add_label_to_every_page():
    result = fitz.open(stream=add_page_numbers(make_pdf(3), "bottom-center", 5, "Hal {n}"), filetype="pdf")
    assert result.page_count == 3
    assert "Hal 5" in result[0].get_text()
    assert "Hal 7" in result[2].get_text()


def test_page_numbers_requires_placeholder():
    with pytest.raises(PDFToolError):
        add_page_numbers(make_pdf(1), "bottom-right", 1, "no placeholder")


def test_watermark_adds_text():
    result = fitz.open(stream=add_watermark(make_pdf(1), "DRAFT", 0.3), filetype="pdf")
    assert "DRAFT" in result[0].get_text()


def test_protect_then_unlock_roundtrip():
    protected = protect_pdf(make_pdf(1), "secret1")
    document = fitz.open(stream=protected, filetype="pdf")
    assert document.is_encrypted
    assert not document.authenticate("wrong")
    document.close()
    with pytest.raises(PDFToolError):
        unlock_pdf(protected, "wrong")
    unlocked = fitz.open(stream=unlock_pdf(protected, "secret1"), filetype="pdf")
    assert not unlocked.is_encrypted
    assert unlocked.page_count == 1


def test_pdf_to_jpg_returns_zip_with_one_jpg_per_page():
    archive = zipfile.ZipFile(io.BytesIO(pdf_to_jpg(make_pdf(2), 72)))
    names = sorted(archive.namelist())
    assert names == ["page-001.jpg", "page-002.jpg"]
    assert archive.read(names[0])[:2] == b"\xff\xd8"


def test_images_to_pdf_one_page_per_image():
    pixmap = fitz.Pixmap(fitz.csRGB, fitz.IRect(0, 0, 20, 20), False)
    pixmap.set_rect(pixmap.irect, (255, 0, 0))
    png = pixmap.tobytes("png")
    result = fitz.open(stream=images_to_pdf([("a.png", png), ("b.png", png)]), filetype="pdf")
    assert result.page_count == 2


def test_images_to_pdf_rejects_invalid_image():
    with pytest.raises(PDFToolError):
        images_to_pdf([("bad.png", b"not an image")])
