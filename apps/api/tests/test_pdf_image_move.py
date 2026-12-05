import pymupdf
import pytest

from app.services.pdf_image_move import list_page_images, move_page_image
from app.services.pdf_text_edit import TextEditError


def _pdf_with_image() -> bytes:
    document = pymupdf.open()
    page = document.new_page(width=400, height=300)
    pixmap = pymupdf.Pixmap(pymupdf.csRGB, pymupdf.IRect(0, 0, 50, 50), 0)
    pixmap.set_rect(pixmap.irect, (200, 50, 50))
    page.insert_image(pymupdf.Rect(20, 20, 120, 120), pixmap=pixmap)
    page.insert_text((200, 200), "Keep me", fontsize=20, fontname="helv")
    return document.tobytes()


def test_lists_image_position():
    images = list_page_images(_pdf_with_image(), 1, 10)
    assert len(images) == 1
    assert round(images[0]["x"]) == 20
    assert round(images[0]["y"]) == 20
    assert round(images[0]["width"]) == 100


def test_moves_image_and_keeps_text():
    result = move_page_image(_pdf_with_image(), 1, 0, 100, 50, 10)
    document = pymupdf.open(stream=result, filetype="pdf")
    images = list_page_images(result, 1, 10)
    assert len(images) == 1
    assert round(images[0]["x"]) == 120
    assert round(images[0]["y"]) == 70
    assert "Keep me" in document[0].get_text()


def test_rejects_move_outside_page():
    with pytest.raises(TextEditError):
        move_page_image(_pdf_with_image(), 1, 0, 1000, 0, 10)


def test_rejects_unknown_image_index():
    with pytest.raises(TextEditError):
        move_page_image(_pdf_with_image(), 1, 3, 10, 10, 10)
