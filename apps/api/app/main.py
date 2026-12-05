import logging
import os
import re
import time
from pathlib import PurePosixPath
from typing import Literal

from fastapi import FastAPI, File, Form, HTTPException, Request, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from starlette.responses import JSONResponse, Response

from app.observability import configure_logging, new_request_id, request_id_var
from app.schemas import PDFInspectionResponse
from app.services.pdf_worker import (
    PDFWorkerCrashedError,
    PDFWorkerTimeoutError,
    run_pdf_job,
)
from app.services.pdf_compression import compress_pdf
from app.services.pdf_image_move import list_page_images, move_page_image
from app.services.pdf_merge_split import (
    MAX_MERGE_FILES,
    merge_pdfs,
    split_pdf,
    zip_outputs,
)
from app.services.pdf_text_edit import TextEditError, replace_text_span
from app.services.pdf_tools import (
    PDFToolError,
    add_page_numbers,
    add_watermark,
    crop_pages,
    edit_metadata,
    extract_images,
    extract_pages,
    flatten_pdf,
    images_to_pdf,
    redact_text,
    repair_pdf,
    pdf_to_jpg,
    pdf_to_png,
    pdf_to_text,
    reorder_pages,
    rotate_pages,
    protect_pdf,
    unlock_pdf,
)
from app.services.pdf_to_word import (
    NoExtractableContentError,
    OCREngineUnavailableError,
    OCRPageLimitError,
    convert_pdf_to_word,
)
from app.services.pdf_inspection import (
    EncryptedPDFError,
    InvalidPDFError,
    PDFPageLimitError,
    inspect_pdf,
)

MAX_UPLOAD_BYTES = 25 * 1024 * 1024
MAX_PDF_PAGES = 1000
READ_CHUNK_BYTES = 1024 * 1024
PDF_HEADER_WINDOW_BYTES = 1024
MAX_IMAGE_BYTES_LIMIT = 25 * 1024 * 1024


async def _read_pdf_upload(file: UploadFile) -> tuple[str, bytes]:
    try:
        file_name = PurePosixPath(
            (file.filename or "document.pdf").replace("\\", "/")
        ).name
        if not file_name.lower().endswith(".pdf"):
            raise HTTPException(status_code=415, detail="Only PDF files are supported.")

        content = bytearray()
        while chunk := await file.read(READ_CHUNK_BYTES):
            if len(content) + len(chunk) > MAX_UPLOAD_BYTES:
                raise HTTPException(
                    status_code=413,
                    detail=f"PDF files must be {MAX_UPLOAD_BYTES // (1024 * 1024)} MB or smaller.",
                )
            content.extend(chunk)

        if b"%PDF-" not in content[:PDF_HEADER_WINDOW_BYTES]:
            raise HTTPException(status_code=415, detail="The uploaded file is not a PDF.")

        return file_name, bytes(content)
    finally:
        await file.close()


def _configured_origins() -> list[str]:
    configured = os.getenv("PAPERMIND_WEB_ORIGINS")
    if configured:
        return [origin.strip() for origin in configured.split(",") if origin.strip()]
    return [
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "http://localhost:3001",
        "http://127.0.0.1:3001",
    ]


app = FastAPI(
    title="PaperMind API",
    description="Python API for PDF inspection and document processing.",
    version="0.1.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=_configured_origins(),
    allow_credentials=False,
    allow_methods=["GET", "POST"],
    allow_headers=["*"],
    # Lets the browser read the server-chosen download filename.
    expose_headers=["Content-Disposition"],
)

configure_logging()
request_log = logging.getLogger("papermind.request")


@app.middleware("http")
async def _log_requests(request: Request, call_next) -> Response:
    request_id = new_request_id(request.headers.get("x-request-id"))
    token = request_id_var.set(request_id)
    started = time.perf_counter()
    try:
        try:
            response = await call_next(request)
        except Exception:
            request_log.exception("method=%s path=%s status=500", request.method, request.url.path)
            raise
        duration_ms = round((time.perf_counter() - started) * 1000)
        response.headers["X-Request-ID"] = request_id
        request_log.info(
            "method=%s path=%s status=%s duration_ms=%s",
            request.method,
            request.url.path,
            response.status_code,
            duration_ms,
        )
        return response
    finally:
        request_id_var.reset(token)


@app.exception_handler(PDFWorkerTimeoutError)
async def _handle_pdf_timeout(_request, _exc: PDFWorkerTimeoutError) -> JSONResponse:
    return JSONResponse(
        status_code=503,
        content={"detail": "PDF processing took too long. Try a smaller file or fewer pages."},
    )


@app.exception_handler(PDFWorkerCrashedError)
async def _handle_pdf_crash(_request, _exc: PDFWorkerCrashedError) -> JSONResponse:
    return JSONResponse(
        status_code=503,
        content={"detail": "PDF processing failed. Try a smaller or simpler file."},
    )


@app.get("/api/v1/health")
async def health_check() -> dict[str, str]:
    return {"status": "ok"}


@app.post(
    "/api/v1/pdf/inspect",
    response_model=PDFInspectionResponse,
)
async def inspect_uploaded_pdf(
    file: UploadFile = File(...),
) -> PDFInspectionResponse:
    file_name, content = await _read_pdf_upload(file)

    try:
        return await run_pdf_job(
            inspect_pdf,
            content,
            file_name,
            MAX_PDF_PAGES,
        )
    except EncryptedPDFError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    except InvalidPDFError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    except PDFPageLimitError as exc:
        raise HTTPException(status_code=413, detail=str(exc)) from exc


@app.post("/api/v1/pdf/convert-to-word")
async def convert_uploaded_pdf_to_word(
    file: UploadFile = File(...),
) -> Response:
    file_name, content = await _read_pdf_upload(file)

    try:
        word_content = await run_pdf_job(
            convert_pdf_to_word,
            content,
            file_name,
            MAX_PDF_PAGES,
        )
    except EncryptedPDFError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    except InvalidPDFError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    except PDFPageLimitError as exc:
        raise HTTPException(status_code=413, detail=str(exc)) from exc
    except OCRPageLimitError as exc:
        raise HTTPException(status_code=413, detail=str(exc)) from exc
    except OCREngineUnavailableError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    except NoExtractableContentError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc

    safe_stem = (
        re.sub(r"[^A-Za-z0-9._-]+", "_", PurePosixPath(file_name).stem).strip("._-")
        or "document"
    )
    return Response(
        content=word_content,
        media_type=(
            "application/vnd.openxmlformats-officedocument."
            "wordprocessingml.document"
        ),
        headers={
            "Content-Disposition": f'attachment; filename="{safe_stem}_converted.docx"'
        },
    )


@app.post("/api/v1/pdf/compress")
async def compress_uploaded_pdf(
    file: UploadFile = File(...),
    profile: Literal["balanced", "strong"] = Form("balanced"),
) -> Response:
    file_name, content = await _read_pdf_upload(file)

    try:
        compressed_content = await run_pdf_job(
            compress_pdf,
            content,
            profile,
            MAX_PDF_PAGES,
        )
    except EncryptedPDFError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    except InvalidPDFError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    except PDFPageLimitError as exc:
        raise HTTPException(status_code=413, detail=str(exc)) from exc

    safe_stem = (
        re.sub(r"[^A-Za-z0-9._-]+", "_", PurePosixPath(file_name).stem).strip("._-")
        or "document"
    )
    return Response(
        content=compressed_content,
        media_type="application/pdf",
        headers={
            "Content-Disposition": f'attachment; filename="{safe_stem}_compressed.pdf"',
            "X-Original-Size": str(len(content)),
        },
    )


@app.post("/api/v1/pdf/edit-text")
async def edit_uploaded_pdf_text(
    file: UploadFile = File(...),
    page_number: int = Form(...),
    find_text: str = Form(...),
    new_text: str = Form(...),
) -> Response:
    file_name, content = await _read_pdf_upload(file)

    try:
        edited_content, fits = await run_pdf_job(
            replace_text_span,
            content,
            page_number,
            find_text,
            new_text,
            MAX_PDF_PAGES,
        )
    except (EncryptedPDFError, InvalidPDFError, TextEditError) as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    except PDFPageLimitError as exc:
        raise HTTPException(status_code=413, detail=str(exc)) from exc

    safe_stem = (
        re.sub(r"[^A-Za-z0-9._-]+", "_", PurePosixPath(file_name).stem).strip("._-")
        or "document"
    )
    return Response(
        content=edited_content,
        media_type="application/pdf",
        headers={
            "Content-Disposition": f'attachment; filename="{safe_stem}_edited.pdf"',
            "X-Text-Fits": "true" if fits else "false",
        },
    )


@app.post("/api/v1/pdf/images")
async def list_uploaded_pdf_images(
    file: UploadFile = File(...),
    page_number: int = Form(...),
) -> dict:
    _, content = await _read_pdf_upload(file)

    try:
        images = await run_pdf_job(list_page_images, content, page_number, MAX_PDF_PAGES)
    except (EncryptedPDFError, InvalidPDFError, TextEditError) as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    except PDFPageLimitError as exc:
        raise HTTPException(status_code=413, detail=str(exc)) from exc
    return {"images": images}


@app.post("/api/v1/pdf/move-image")
async def move_uploaded_pdf_image(
    file: UploadFile = File(...),
    page_number: int = Form(...),
    image_index: int = Form(...),
    dx: float = Form(...),
    dy: float = Form(...),
) -> Response:
    file_name, content = await _read_pdf_upload(file)

    try:
        moved_content = await run_pdf_job(
            move_page_image, content, page_number, image_index, dx, dy, MAX_PDF_PAGES
        )
    except (EncryptedPDFError, InvalidPDFError, TextEditError) as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    except PDFPageLimitError as exc:
        raise HTTPException(status_code=413, detail=str(exc)) from exc

    safe_stem = (
        re.sub(r"[^A-Za-z0-9._-]+", "_", PurePosixPath(file_name).stem).strip("._-")
        or "document"
    )
    return Response(
        content=moved_content,
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="{safe_stem}_moved.pdf"'},
    )


def _stem(file_name: str) -> str:
    return (
        re.sub(r"[^A-Za-z0-9._-]+", "_", PurePosixPath(file_name).stem).strip("._-")
        or "document"
    )


def _tool_response(
    content: bytes, media_type: str, file_name: str
) -> Response:
    return Response(
        content=content,
        media_type=media_type,
        headers={"Content-Disposition": f'attachment; filename="{file_name}"'},
    )


@app.post("/api/v1/tools/page-numbers")
async def add_page_numbers_endpoint(
    file: UploadFile = File(...),
    position: Literal["bottom-center", "bottom-right", "top-center", "top-right"] = Form("bottom-center"),
    start: int = Form(1, ge=0, le=100000),
    fmt: str = Form("{n}", max_length=40),
) -> Response:
    file_name, content = await _read_pdf_upload(file)
    try:
        result = await run_pdf_job(add_page_numbers, content, position, start, fmt)
    except PDFToolError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    return _tool_response(result, "application/pdf", f"{_stem(file_name)}_numbered.pdf")


@app.post("/api/v1/tools/watermark")
async def add_watermark_endpoint(
    file: UploadFile = File(...),
    text: str = Form(..., max_length=80),
    opacity: float = Form(0.3, ge=0.05, le=1.0),
) -> Response:
    file_name, content = await _read_pdf_upload(file)
    try:
        result = await run_pdf_job(add_watermark, content, text, opacity)
    except PDFToolError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    return _tool_response(result, "application/pdf", f"{_stem(file_name)}_watermarked.pdf")


@app.post("/api/v1/tools/protect")
async def protect_pdf_endpoint(
    file: UploadFile = File(...),
    password: str = Form(..., min_length=4, max_length=128),
) -> Response:
    file_name, content = await _read_pdf_upload(file)
    try:
        result = await run_pdf_job(protect_pdf, content, password)
    except PDFToolError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    return _tool_response(result, "application/pdf", f"{_stem(file_name)}_protected.pdf")


@app.post("/api/v1/tools/unlock")
async def unlock_pdf_endpoint(
    file: UploadFile = File(...),
    password: str = Form("", max_length=128),
) -> Response:
    file_name, content = await _read_pdf_upload(file)
    try:
        result = await run_pdf_job(unlock_pdf, content, password)
    except PDFToolError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    return _tool_response(result, "application/pdf", f"{_stem(file_name)}_unlocked.pdf")


@app.post("/api/v1/tools/pdf-to-jpg")
async def pdf_to_jpg_endpoint(
    file: UploadFile = File(...),
    dpi: int = Form(150, ge=72, le=300),
) -> Response:
    file_name, content = await _read_pdf_upload(file)
    try:
        result = await run_pdf_job(pdf_to_jpg, content, dpi)
    except PDFToolError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    return _tool_response(result, "application/zip", f"{_stem(file_name)}_images.zip")


@app.post("/api/v1/tools/images-to-pdf")
async def images_to_pdf_endpoint(files: list[UploadFile] = File(...)) -> Response:
    if len(files) > 100:
        raise HTTPException(status_code=413, detail="Add at most 100 images.")
    images: list[tuple[str, bytes]] = []
    for upload in files:
        try:
            name = PurePosixPath((upload.filename or "image").replace("\\", "/")).name
            data = bytearray()
            while chunk := await upload.read(READ_CHUNK_BYTES):
                data.extend(chunk)
                if len(data) > MAX_IMAGE_BYTES_LIMIT:
                    raise HTTPException(status_code=413, detail="Each image must be 25 MB or smaller.")
            images.append((name, bytes(data)))
        finally:
            await upload.close()
    try:
        result = await run_pdf_job(images_to_pdf, images)
    except PDFToolError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    return _tool_response(result, "application/pdf", "images_combined.pdf")


@app.post("/api/v1/tools/rotate")
async def rotate_pdf_endpoint(
    file: UploadFile = File(...),
    angle: int = Form(90),
    pages: str = Form("", max_length=200),
) -> Response:
    file_name, content = await _read_pdf_upload(file)
    try:
        result = await run_pdf_job(rotate_pages, content, angle, pages)
    except PDFToolError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    return _tool_response(result, "application/pdf", f"{_stem(file_name)}_rotated.pdf")


@app.post("/api/v1/tools/extract-pages")
async def extract_pages_endpoint(
    file: UploadFile = File(...),
    pages: str = Form(..., max_length=200),
    mode: Literal["extract", "delete"] = Form("extract"),
) -> Response:
    file_name, content = await _read_pdf_upload(file)
    try:
        result = await run_pdf_job(extract_pages, content, pages, mode)
    except PDFToolError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    suffix = "extracted" if mode == "extract" else "trimmed"
    return _tool_response(result, "application/pdf", f"{_stem(file_name)}_{suffix}.pdf")


@app.post("/api/v1/tools/reorder-pages")
async def reorder_pages_endpoint(
    file: UploadFile = File(...),
    order: str = Form(..., max_length=200),
) -> Response:
    file_name, content = await _read_pdf_upload(file)
    try:
        result = await run_pdf_job(reorder_pages, content, order)
    except PDFToolError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    return _tool_response(result, "application/pdf", f"{_stem(file_name)}_reordered.pdf")


@app.post("/api/v1/tools/pdf-to-png")
async def pdf_to_png_endpoint(
    file: UploadFile = File(...),
    dpi: int = Form(150, ge=72, le=300),
) -> Response:
    file_name, content = await _read_pdf_upload(file)
    try:
        result = await run_pdf_job(pdf_to_png, content, dpi)
    except PDFToolError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    return _tool_response(result, "application/zip", f"{_stem(file_name)}_images.zip")


@app.post("/api/v1/tools/pdf-to-text")
async def pdf_to_text_endpoint(file: UploadFile = File(...)) -> Response:
    file_name, content = await _read_pdf_upload(file)
    try:
        result = await run_pdf_job(pdf_to_text, content)
    except PDFToolError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    return _tool_response(result, "text/plain; charset=utf-8", f"{_stem(file_name)}.txt")


@app.post("/api/v1/tools/crop")
async def crop_pdf_endpoint(
    file: UploadFile = File(...),
    left: float = Form(0, ge=0, le=2000),
    top: float = Form(0, ge=0, le=2000),
    right: float = Form(0, ge=0, le=2000),
    bottom: float = Form(0, ge=0, le=2000),
) -> Response:
    file_name, content = await _read_pdf_upload(file)
    try:
        result = await run_pdf_job(crop_pages, content, left, top, right, bottom)
    except PDFToolError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    return _tool_response(result, "application/pdf", f"{_stem(file_name)}_cropped.pdf")


@app.post("/api/v1/tools/extract-images")
async def extract_images_endpoint(file: UploadFile = File(...)) -> Response:
    file_name, content = await _read_pdf_upload(file)
    try:
        result = await run_pdf_job(extract_images, content)
    except PDFToolError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    return _tool_response(result, "application/zip", f"{_stem(file_name)}_images.zip")


@app.post("/api/v1/tools/redact")
async def redact_pdf_endpoint(
    file: UploadFile = File(...),
    text: str = Form(..., max_length=200),
) -> Response:
    file_name, content = await _read_pdf_upload(file)
    try:
        result = await run_pdf_job(redact_text, content, text)
    except PDFToolError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    return _tool_response(result, "application/pdf", f"{_stem(file_name)}_redacted.pdf")


@app.post("/api/v1/tools/flatten")
async def flatten_pdf_endpoint(file: UploadFile = File(...)) -> Response:
    file_name, content = await _read_pdf_upload(file)
    try:
        result = await run_pdf_job(flatten_pdf, content)
    except PDFToolError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    return _tool_response(result, "application/pdf", f"{_stem(file_name)}_flattened.pdf")


@app.post("/api/v1/tools/metadata")
async def edit_metadata_endpoint(
    file: UploadFile = File(...),
    title: str = Form("", max_length=300),
    author: str = Form("", max_length=300),
    subject: str = Form("", max_length=300),
    keywords: str = Form("", max_length=300),
) -> Response:
    file_name, content = await _read_pdf_upload(file)
    try:
        result = await run_pdf_job(edit_metadata, content, title, author, subject, keywords)
    except PDFToolError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    return _tool_response(result, "application/pdf", f"{_stem(file_name)}_metadata.pdf")


@app.post("/api/v1/tools/repair")
async def repair_pdf_endpoint(file: UploadFile = File(...)) -> Response:
    file_name, content = await _read_pdf_upload(file)
    try:
        result = await run_pdf_job(repair_pdf, content)
    except PDFToolError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    return _tool_response(result, "application/pdf", f"{_stem(file_name)}_repaired.pdf")



@app.post("/api/v1/tools/merge-split")
async def merge_split_endpoint(
    files: list[UploadFile] = File(...),
    ranges: str = Form("", max_length=500),
) -> Response:
    # Blank ranges merge all files in order; ranges split the single file into one output per range.
    if ranges.strip():
        if len(files) != 1:
            raise HTTPException(status_code=422, detail="Choose one PDF file to split.")
        file_name, content = await _read_pdf_upload(files[0])
        stem = _stem(file_name)
        try:
            outputs = await run_pdf_job(split_pdf, content, ranges)
        except PDFToolError as exc:
            raise HTTPException(status_code=422, detail=str(exc)) from exc
        if len(outputs) == 1:
            label, data = outputs[0]
            return _tool_response(data, "application/pdf", f"{stem}_pages_{label}.pdf")
        archive = await run_pdf_job(zip_outputs, outputs, stem)
        return _tool_response(archive, "application/zip", f"{stem}_split.zip")

    if len(files) > MAX_MERGE_FILES:
        raise HTTPException(
            status_code=413, detail=f"Choose no more than {MAX_MERGE_FILES} PDF files."
        )
    documents: list[bytes] = []
    first_name = "merged"
    for index, upload in enumerate(files):
        file_name, content = await _read_pdf_upload(upload)
        if index == 0:
            first_name = file_name
        documents.append(content)
    try:
        result = await run_pdf_job(merge_pdfs, documents)
    except PDFToolError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    return _tool_response(result, "application/pdf", f"{_stem(first_name)}_merged.pdf")
