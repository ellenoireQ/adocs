import io
import zipfile

import fitz
import pytest

from app.services.pdf_tools import (
    PDFToolError,
    add_page_numbers,
    add_watermark,
    crop_pages,
    edit_metadata,
    extract_images,
    extract_pages,
    flatten_pdf,
    redact_text,
    repair_pdf,
    images_to_pdf,
    pdf_to_jpg,
    pdf_to_png,
    pdf_to_text,
    protect_pdf,
    reorder_pages,
    rotate_pages,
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


def test_protect_owner_password_is_not_derived_from_user_password():
    protected = protect_pdf(make_pdf(1), "secret1")
    document = fitz.open(stream=protected, filetype="pdf")
    assert not document.authenticate("secret1-owner")
    document.close()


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


def page_texts(content: bytes) -> list[str]:
    document = fitz.open(stream=content, filetype="pdf")
    texts = [page.get_text().strip() for page in document]
    document.close()
    return texts


def test_rotate_all_pages_adds_angle():
    result = fitz.open(stream=rotate_pages(make_pdf(2), 90, ""), filetype="pdf")
    assert [page.rotation for page in result] == [90, 90]


def test_rotate_selected_pages_only():
    result = fitz.open(stream=rotate_pages(make_pdf(3), 180, "2"), filetype="pdf")
    assert [page.rotation for page in result] == [0, 180, 0]


def test_rotate_rejects_invalid_angle():
    with pytest.raises(PDFToolError):
        rotate_pages(make_pdf(1), 45, "")


def test_extract_keeps_listed_pages_in_order():
    assert page_texts(extract_pages(make_pdf(4), "3,1", "extract")) == ["Page 3", "Page 1"]


def test_delete_removes_listed_pages():
    assert page_texts(extract_pages(make_pdf(4), "2-3", "delete")) == ["Page 1", "Page 4"]


def test_delete_all_pages_is_rejected():
    with pytest.raises(PDFToolError):
        extract_pages(make_pdf(2), "1-2", "delete")


def test_reorder_requires_every_page_once():
    assert page_texts(reorder_pages(make_pdf(3), "3,1,2")) == ["Page 3", "Page 1", "Page 2"]
    with pytest.raises(PDFToolError):
        reorder_pages(make_pdf(3), "1,2")


def test_pdf_to_png_packages_each_page():
    with zipfile.ZipFile(io.BytesIO(pdf_to_png(make_pdf(2), 72))) as archive:
        assert archive.namelist() == ["page-001.png", "page-002.png"]
        assert archive.read("page-001.png").startswith(b"\x89PNG")


def test_pdf_to_text_separates_pages():
    text = pdf_to_text(make_pdf(2)).decode("utf-8")
    assert "--- Page 1 ---" in text and "Page 2" in text


def test_crop_pages_shrinks_cropbox() -> None:
    result = crop_pages(make_pdf(1), 10, 20, 30, 40)
    box = fitz.open(stream=result, filetype="pdf")[0].cropbox
    assert box.x0 == 10 and box.y0 == 20


def test_crop_pages_rejects_oversized_margins() -> None:
    with pytest.raises(PDFToolError):
        crop_pages(make_pdf(1), 400, 0, 400, 0)


def test_redact_text_removes_matching_text() -> None:
    document = fitz.open()
    page = document.new_page()
    page.insert_text((72, 72), "SECRET value")
    page.insert_text((72, 120), "keep this")
    result = redact_text(document.tobytes(), "SECRET")
    text = fitz.open(stream=result, filetype="pdf")[0].get_text()
    assert "SECRET" not in text
    assert "keep this" in text


def test_redact_text_requires_match() -> None:
    with pytest.raises(PDFToolError):
        redact_text(make_pdf(1), "missing-token")


def test_edit_metadata_sets_title() -> None:
    result = edit_metadata(make_pdf(1), "Report", "Me", "", "")
    assert fitz.open(stream=result, filetype="pdf").metadata["title"] == "Report"


def test_edit_metadata_keeps_fields_left_blank() -> None:
    first = edit_metadata(make_pdf(1), "Report", "Me", "", "")
    second = edit_metadata(first, "", "", "", "")
    assert fitz.open(stream=second, filetype="pdf").metadata["title"] == "Report"


def test_extract_images_requires_images() -> None:
    with pytest.raises(PDFToolError):
        extract_images(make_pdf(1))


def test_flatten_and_repair_return_pdf() -> None:
    assert fitz.open(stream=flatten_pdf(make_pdf(2)), filetype="pdf").page_count == 2
    assert fitz.open(stream=repair_pdf(make_pdf(2)), filetype="pdf").page_count == 2
