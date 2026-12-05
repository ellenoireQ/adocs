"""Server-side merge and split. Limits are enforced here, not only in the browser."""

from __future__ import annotations

import io
import re
import zipfile

import fitz

from app.services.pdf_tools import PDFToolError, _open

MAX_MERGE_FILES = 10
MAX_MERGE_BYTES = 100 * 1024 * 1024
MAX_PAGES = 1000
MAX_SPLIT_OUTPUTS = 20


def _load_pages(content: bytes) -> int:
    document = _open(content)
    try:
        if document.is_encrypted:
            raise PDFToolError("Unlock the PDF before merging or splitting it.")
        return document.page_count
    finally:
        document.close()


def merge_pdfs(documents: list[bytes]) -> bytes:
    if len(documents) < 2:
        raise PDFToolError("Choose at least two PDF files to merge.")
    if len(documents) > MAX_MERGE_FILES:
        raise PDFToolError(f"Choose no more than {MAX_MERGE_FILES} PDF files.")
    if sum(len(content) for content in documents) > MAX_MERGE_BYTES:
        raise PDFToolError("The combined PDF files must be 100 MB or smaller.")

    total_pages = 0
    for content in documents:
        total_pages += _load_pages(content)
        if total_pages > MAX_PAGES:
            raise PDFToolError(f"The merged PDF cannot exceed {MAX_PAGES} pages.")

    merged = fitz.open()
    try:
        for content in documents:
            source = fitz.open(stream=content, filetype="pdf")
            try:
                merged.insert_pdf(source)
            finally:
                source.close()
        return merged.tobytes(garbage=3, deflate=True)
    finally:
        merged.close()


def parse_page_ranges(text: str, page_count: int) -> list[list[int]]:
    """Parse ranges such as "1-2, 3" into 1-based page lists; ranges must not overlap."""
    if not text.strip():
        raise PDFToolError("Enter at least one page or page range.")

    ranges = [part.strip() for part in text.split(",")]
    if len(ranges) > MAX_SPLIT_OUTPUTS:
        raise PDFToolError(f"Use no more than {MAX_SPLIT_OUTPUTS} page ranges.")

    selected: set[int] = set()
    parsed: list[list[int]] = []
    for part in ranges:
        match = re.fullmatch(r"(\d+)(?:\s*-\s*(\d+))?", part)
        if not match:
            raise PDFToolError(f'"{part}" is not a valid page or range.')
        start = int(match.group(1))
        end = int(match.group(2)) if match.group(2) else start
        if start < 1 or end < start or end > page_count:
            raise PDFToolError(f'Page range "{part}" must be between 1 and {page_count}.')
        pages = list(range(start, end + 1))
        if any(page in selected for page in pages):
            raise PDFToolError(f'Page range "{part}" overlaps a previous range.')
        selected.update(pages)
        parsed.append(pages)
    return parsed


def split_pdf(content: bytes, text: str) -> list[tuple[str, bytes]]:
    """Return (range label, PDF bytes) for each range, e.g. ("1-2", b"...")."""
    page_count = _load_pages(content)
    if page_count > MAX_PAGES:
        raise PDFToolError(f"The PDF cannot exceed {MAX_PAGES} pages.")

    source = fitz.open(stream=content, filetype="pdf")
    outputs: list[tuple[str, bytes]] = []
    try:
        for pages in parse_page_ranges(text, page_count):
            target = fitz.open()
            try:
                target.insert_pdf(source, from_page=pages[0] - 1, to_page=pages[-1] - 1)
                label = f"{pages[0]}" if len(pages) == 1 else f"{pages[0]}-{pages[-1]}"
                outputs.append((label, target.tobytes(garbage=3, deflate=True)))
            finally:
                target.close()
    finally:
        source.close()
    return outputs


def zip_outputs(outputs: list[tuple[str, bytes]], stem: str) -> bytes:
    buffer = io.BytesIO()
    with zipfile.ZipFile(buffer, "w", zipfile.ZIP_DEFLATED) as archive:
        for label, data in outputs:
            archive.writestr(f"{stem}_pages_{label}.pdf", data)
    return buffer.getvalue()
