# PaperMind Python API

FastAPI backend for PDF inspection and processing. Uploaded documents are
processed in memory and are not stored.

## Setup

From `apps/api` on Windows:

```powershell
py -3 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements-dev.txt
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --port 8000
```

The API is available at `http://localhost:8000`; interactive API documentation
is at `http://localhost:8000/docs`.

## Endpoints

- `GET /api/v1/health` - liveness check.
- `POST /api/v1/pdf/inspect` - upload a PDF as multipart field `file` and
  receive document metadata, page dimensions, and basic statistics.
- `POST /api/v1/pdf/convert-to-word` - upload a PDF as multipart field `file`
  and download a `.docx` with best-effort page layout, text, and embedded images.
- `POST /api/v1/pdf/compress` - upload a PDF as multipart field `file`, optionally
  set `profile` to `balanced` or `strong`, and download an optimized PDF. Image
  compression can reduce image detail; text and vector content are retained.

PDF endpoints accept `.pdf` files up to 25 MB and 1,000 pages. Encrypted
PDFs are not supported. Uploaded files are processed in memory and are not stored.
Conversion approximates page dimensions and the
position, size, and basic styling of extracted text and images; exact layout
fidelity is not guaranteed. Image-only scanned pages are included as images but
do not become editable text. Configure allowed browser origins with the
comma-separated `PAPERMIND_WEB_ORIGINS` environment variable.

## Tests

```powershell
pytest
```

This is the initial processing API only. Authentication, durable document
storage, authorization, OCR, and isolated PDF processing are not implemented
yet.
