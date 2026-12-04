import os
from pathlib import PurePosixPath

from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from starlette.concurrency import run_in_threadpool

from app.schemas import PDFInspectionResponse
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
    file_name = PurePosixPath((file.filename or "document.pdf").replace("\\", "/")).name
    if not file_name.lower().endswith(".pdf"):
        raise HTTPException(status_code=415, detail="Only PDF files are supported.")

    content = bytearray()
    try:
        while chunk := await file.read(READ_CHUNK_BYTES):
            if len(content) + len(chunk) > MAX_UPLOAD_BYTES:
                raise HTTPException(
                    status_code=413,
                    detail=f"PDF files must be {MAX_UPLOAD_BYTES // (1024 * 1024)} MB or smaller.",
                )
            content.extend(chunk)
    finally:
        await file.close()

    if b"%PDF-" not in content[:PDF_HEADER_WINDOW_BYTES]:
        raise HTTPException(status_code=415, detail="The uploaded file is not a PDF.")

    try:
        return await run_in_threadpool(
            inspect_pdf,
            bytes(content),
            file_name,
            MAX_PDF_PAGES,
        )
    except EncryptedPDFError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    except InvalidPDFError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    except PDFPageLimitError as exc:
        raise HTTPException(status_code=413, detail=str(exc)) from exc
