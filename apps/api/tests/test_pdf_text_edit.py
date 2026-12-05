import pymupdf
import pytest

from app.services.pdf_inspection import InvalidPDFError
from app.services.pdf_text_edit import TextEditError, replace_text_span


def _pdf(text: str, color=(0, 0, 0), image: bool = False) -> bytes:
    document = pymupdf.open()
    page = document.new_page(width=400, height=300)
    if image:
        pixmap = pymupdf.Pixmap(pymupdf.csRGB, pymupdf.IRect(0, 0, 200, 200), 0)
        pixmap.set_rect(pixmap.irect, (200, 50, 50))
        page.insert_image(pymupdf.Rect(0, 0, 400, 300), pixmap=pixmap)
    page.insert_text((40, 80), text, fontsize=20, fontname="helv", color=color)
    return document.tobytes()


def test_replaces_text_and_removes_old_text():
    result, fits = replace_text_span(_pdf("Hello World"), 1, "Hello", "Bye Dunia", 10)
    document = pymupdf.open(stream=result, filetype="pdf")
    text = document[0].get_text()
    assert "Bye Dunia" in text
    assert "Hello" not in text
    assert fits is True


def test_keeps_images_on_page():
    result, _ = replace_text_span(_pdf("Text on image", image=True), 1, "Text", "New", 10)
    document = pymupdf.open(stream=result, filetype="pdf")
    assert len(document[0].get_images()) == 1


def test_keeps_original_color():
    result, _ = replace_text_span(_pdf("Red", color=(1, 0, 0)), 1, "Red", "Blue?", 10)
    document = pymupdf.open(stream=result, filetype="pdf")
    span = next(s for b in document[0].get_text("dict")["blocks"] for l in b.get("lines", []) for s in l["spans"])
    assert span["color"] == 0xFF0000


def test_reports_overflow_when_text_does_not_fit():
    long_text = "A very long replacement sentence that will never fit in this box at all"
    _, fits = replace_text_span(_pdf("Short"), 1, "Short", long_text, 10)
    assert fits is False


def test_missing_text_raises():
    with pytest.raises(TextEditError):
        replace_text_span(_pdf("Hello"), 1, "Nothing", "X", 10)


def test_invalid_pdf_raises():
    with pytest.raises(InvalidPDFError):
        replace_text_span(b"not a pdf", 1, "a", "b", 10)
