"""Deterministic PDF utilities: page numbers, watermark, protect, unlock, PDF to JPG, images to PDF."""

from __future__ import annotations

import io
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
        return document.tobytes(
            garbage=3,
            deflate=True,
            encryption=fitz.PDF_ENCRYPT_AES_256,
            user_pw=password,
            owner_pw=password + "-owner",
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
