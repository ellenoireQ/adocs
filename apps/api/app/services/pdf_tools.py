"""Deterministic PDF utilities: page numbers, watermark, protect, unlock, conversions, page edits."""

from __future__ import annotations

import io
import secrets
import zipfile
from typing import Literal

import fitz


class PDFToolError(ValueError):
    """Raised when a tool cannot process the input. Message is safe to show to users."""


Position = Literal["bottom-center", "bottom-right", "top-center", "top-right"]

MAX_PAGE_OUTPUT_DPI = 300
MAX_IMAGE_BYTES = 25 * 1024 * 1024


def _open(content: bytes) -> fitz.Document:
    try:
        document = fitz.open(stream=content, filetype="pdf")
    except Exception as exc:  # PyMuPDF raises several error types
        raise PDFToolError("The PDF could not be opened.") from exc
    return document


def _save(document: fitz.Document) -> bytes:
    return document.tobytes(garbage=3, deflate=True)


def add_page_numbers(content: bytes, position: Position, start: int, fmt: str) -> bytes:
    if "{n}" not in fmt:
        raise PDFToolError("The format must contain {n} for the page number.")
    document = _open(content)
    try:
        if document.is_encrypted:
            raise PDFToolError("Unlock the PDF before adding page numbers.")
        for index, page in enumerate(document):
            label = fmt.replace("{n}", str(start + index))
            rect = page.rect
            width = fitz.get_text_length(label, fontname="helv", fontsize=10)
            margin = 24
            x = (rect.width - width) / 2 if "center" in position else (
                rect.width - width - margin if "right" in position else margin
            )
            y = rect.height - margin if position.startswith("bottom") else margin + 10
            page.insert_text((x, y), label, fontsize=10, fontname="helv", color=(0.2, 0.2, 0.2))
        return _save(document)
    finally:
        document.close()


def add_watermark(content: bytes, text: str, opacity: float) -> bytes:
    if not text.strip():
        raise PDFToolError("Watermark text is required.")
    document = _open(content)
    try:
        if document.is_encrypted:
            raise PDFToolError("Unlock the PDF before adding a watermark.")
        for page in document:
            rect = page.rect
            font_size = max(24.0, min(rect.width, rect.height) / 8)
            text_width = fitz.get_text_length(text, fontname="helv", fontsize=font_size)
            point = fitz.Point(rect.width / 2 - text_width / 2, rect.height / 2 + font_size / 3)
            page.insert_text(
                point,
                text,
                fontsize=font_size,
                fontname="helv",
                color=(0.6, 0.6, 0.6),
                fill_opacity=opacity,
                overlay=True,
                morph=(fitz.Point(rect.width / 2, rect.height / 2), fitz.Matrix(45)),
            )
        return _save(document)
    finally:
        document.close()


def protect_pdf(content: bytes, password: str) -> bytes:
    if len(password) < 4:
        raise PDFToolError("The password must be at least 4 characters.")
    document = _open(content)
    try:
        if document.is_encrypted:
            raise PDFToolError("The PDF is already protected.")
        permissions = fitz.PDF_PERM_PRINT | fitz.PDF_PERM_COPY | fitz.PDF_PERM_ANNOTATE
        # A random owner password keeps the permission restrictions enforceable:
        # a derived one would let anyone who knows the open password lift them.
        return document.tobytes(
            garbage=3,
            deflate=True,
            encryption=fitz.PDF_ENCRYPT_AES_256,
            user_pw=password,
            owner_pw=secrets.token_urlsafe(24),  # PyMuPDF caps passwords at 40 characters
            permissions=permissions,
        )
    finally:
        document.close()


def unlock_pdf(content: bytes, password: str) -> bytes:
    document = _open(content)
    try:
        if document.is_encrypted and not document.authenticate(password):
            raise PDFToolError("The password is incorrect.")
        return document.tobytes(garbage=3, deflate=True, encryption=fitz.PDF_ENCRYPT_NONE)
    finally:
        document.close()


def pdf_to_jpg(content: bytes, dpi: int) -> bytes:
    if not 72 <= dpi <= MAX_PAGE_OUTPUT_DPI:
        raise PDFToolError(f"DPI must be between 72 and {MAX_PAGE_OUTPUT_DPI}.")
    document = _open(content)
    try:
        if document.is_encrypted:
            raise PDFToolError("Unlock the PDF before converting it to images.")
        if document.page_count == 0:
            raise PDFToolError("The PDF has no pages.")
        buffer = io.BytesIO()
        with zipfile.ZipFile(buffer, "w", zipfile.ZIP_DEFLATED) as archive:
            for index, page in enumerate(document, start=1):
                pixmap = page.get_pixmap(dpi=dpi, alpha=False)
                archive.writestr(f"page-{index:03d}.jpg", pixmap.tobytes("jpeg", jpg_quality=90))
        return buffer.getvalue()
    finally:
        document.close()


def images_to_pdf(images: list[tuple[str, bytes]]) -> bytes:
    if not images:
        raise PDFToolError("Add at least one image.")
    output = fitz.open()
    try:
        for name, data in images:
            if len(data) > MAX_IMAGE_BYTES:
                raise PDFToolError(f"{name} is larger than 25 MB.")
            try:
                image = fitz.open(stream=data)
                pdf_bytes = image.convert_to_pdf()
                image.close()
            except Exception as exc:
                raise PDFToolError(f"{name} is not a supported image.") from exc
            with fitz.open("pdf", pdf_bytes) as image_pdf:
                output.insert_pdf(image_pdf)
        return _save(output)
    finally:
        output.close()


def parse_page_list(spec: str, page_count: int) -> list[int]:
    """Parse a 1-based list such as "1-3, 5" into 0-based indexes, keeping the order given."""
    indexes: list[int] = []
    for token in spec.split(","):
        token = token.strip()
        if not token:
            continue
        start_text, _, end_text = token.partition("-")
        try:
            start = int(start_text)
            end = int(end_text) if end_text else start
        except ValueError as exc:
            raise PDFToolError(f"'{token}' is not a valid page or range.") from exc
        if start > end or start < 1 or end > page_count:
            raise PDFToolError(f"Pages must be between 1 and {page_count}.")
        indexes.extend(range(start - 1, end))
    if not indexes:
        raise PDFToolError("Enter at least one page number.")
    return indexes


def rotate_pages(content: bytes, angle: int, pages: str) -> bytes:
    if angle not in (90, 180, 270):
        raise PDFToolError("Rotation must be 90, 180, or 270 degrees.")
    document = _open(content)
    try:
        if document.is_encrypted:
            raise PDFToolError("Unlock the PDF before rotating it.")
        targets = (
            parse_page_list(pages, document.page_count)
            if pages.strip()
            else range(document.page_count)
        )
        for index in set(targets):
            page = document[index]
            page.set_rotation((page.rotation + angle) % 360)
        return _save(document)
    finally:
        document.close()


def extract_pages(content: bytes, pages: str, mode: str) -> bytes:
    document = _open(content)
    try:
        if document.is_encrypted:
            raise PDFToolError("Unlock the PDF before editing its pages.")
        selected = parse_page_list(pages, document.page_count)
        if mode == "extract":
            keep = selected
        else:
            removed = set(selected)
            keep = [index for index in range(document.page_count) if index not in removed]
            if not keep:
                raise PDFToolError("You cannot delete every page.")
        document.select(keep)
        return _save(document)
    finally:
        document.close()


def reorder_pages(content: bytes, order: str) -> bytes:
    document = _open(content)
    try:
        if document.is_encrypted:
            raise PDFToolError("Unlock the PDF before reordering its pages.")
        new_order = parse_page_list(order, document.page_count)
        if sorted(new_order) != list(range(document.page_count)):
            raise PDFToolError("The order must list every page exactly once.")
        document.select(new_order)
        return _save(document)
    finally:
        document.close()


def pdf_to_png(content: bytes, dpi: int) -> bytes:
    if not 72 <= dpi <= MAX_PAGE_OUTPUT_DPI:
        raise PDFToolError(f"DPI must be between 72 and {MAX_PAGE_OUTPUT_DPI}.")
    document = _open(content)
    try:
        if document.is_encrypted:
            raise PDFToolError("Unlock the PDF before converting it to images.")
        if document.page_count == 0:
            raise PDFToolError("The PDF has no pages.")
        buffer = io.BytesIO()
        with zipfile.ZipFile(buffer, "w", zipfile.ZIP_DEFLATED) as archive:
            for index, page in enumerate(document, start=1):
                pixmap = page.get_pixmap(dpi=dpi, alpha=False)
                archive.writestr(f"page-{index:03d}.png", pixmap.tobytes("png"))
        return buffer.getvalue()
    finally:
        document.close()


def pdf_to_text(content: bytes) -> bytes:
    document = _open(content)
    try:
        if document.is_encrypted:
            raise PDFToolError("Unlock the PDF before extracting its text.")
        parts = [
            f"--- Page {index} ---\n{page.get_text().strip()}"
            for index, page in enumerate(document, start=1)
        ]
        return "\n\n".join(parts).encode("utf-8")
    finally:
        document.close()


def crop_pages(content: bytes, left: float, top: float, right: float, bottom: float) -> bytes:
    if min(left, top, right, bottom) < 0:
        raise PDFToolError("Margins cannot be negative.")
    document = _open(content)
    try:
        if document.is_encrypted:
            raise PDFToolError("Unlock the PDF before cropping it.")
        for page in document:
            box = page.cropbox
            if box.width - left - right <= 0 or box.height - top - bottom <= 0:
                raise PDFToolError("The crop margins are larger than a page.")
            page.set_cropbox(
                fitz.Rect(box.x0 + left, box.y0 + top, box.x1 - right, box.y1 - bottom)
            )
        return _save(document)
    finally:
        document.close()


def extract_images(content: bytes) -> bytes:
    document = _open(content)
    try:
        if document.is_encrypted:
            raise PDFToolError("Unlock the PDF before extracting its images.")
        buffer = io.BytesIO()
        count = 0
        seen: set[int] = set()
        with zipfile.ZipFile(buffer, "w", zipfile.ZIP_DEFLATED) as archive:
            for page_index, page in enumerate(document, start=1):
                for image in page.get_images(full=True):
                    xref = image[0]
                    if xref in seen:
                        continue
                    seen.add(xref)
                    info = document.extract_image(xref)
                    count += 1
                    name = f"page-{page_index:03d}-image-{count:03d}.{info['ext']}"
                    archive.writestr(name, info["image"])
        if count == 0:
            raise PDFToolError("No embedded images were found in this PDF.")
        return buffer.getvalue()
    finally:
        document.close()


def redact_text(content: bytes, text: str) -> bytes:
    if not text.strip():
        raise PDFToolError("Enter the text to redact.")
    document = _open(content)
    try:
        if document.is_encrypted:
            raise PDFToolError("Unlock the PDF before redacting it.")
        found = 0
        for page in document:
            rects = page.search_for(text)
            found += len(rects)
            for rect in rects:
                page.add_redact_annot(rect, fill=(0, 0, 0))
            if rects:
                page.apply_redactions()
        if found == 0:
            raise PDFToolError("The text was not found in this PDF.")
        return _save(document)
    finally:
        document.close()


def flatten_pdf(content: bytes) -> bytes:
    document = _open(content)
    try:
        if document.is_encrypted:
            raise PDFToolError("Unlock the PDF before flattening it.")
        document.bake(annots=True, widgets=True)
        return _save(document)
    finally:
        document.close()


def edit_metadata(content: bytes, title: str, author: str, subject: str, keywords: str) -> bytes:
    document = _open(content)
    try:
        if document.is_encrypted:
            raise PDFToolError("Unlock the PDF before editing its metadata.")
        metadata = dict(document.metadata or {})
        # Blank fields keep the current value instead of silently erasing it.
        fields = {"title": title, "author": author, "subject": subject, "keywords": keywords}
        for key, value in fields.items():
            if value.strip():
                metadata[key] = value.strip()
        document.set_metadata(metadata)
        return _save(document)
    finally:
        document.close()


def repair_pdf(content: bytes) -> bytes:
    try:
        document = fitz.open(stream=content, filetype="pdf")
    except Exception as exc:
        raise PDFToolError("The PDF is too damaged to repair.") from exc
    try:
        if document.is_encrypted:
            raise PDFToolError("Unlock the PDF before repairing it.")
        if document.page_count == 0:
            raise PDFToolError("No readable pages were found in this PDF.")
        return document.tobytes(garbage=4, deflate=True, clean=True)
    finally:
        document.close()
