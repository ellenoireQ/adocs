# PaperMind Python API

FastAPI backend for PDF inspection. Uploaded documents are processed in memory
and are not stored.

## Setup

From `apps/api` on Windows:

```powershell
py -3 -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements-dev.txt
uvicorn app.main:app --reload --port 8000
```

The API is available at `http://localhost:8000`; interactive API documentation
is at `http://localhost:8000/docs`.

## Endpoints

- `GET /api/v1/health` - liveness check.
- `POST /api/v1/pdf/inspect` - upload a PDF as multipart field `file` and
  receive document metadata, page dimensions, and basic statistics.

The inspection endpoint accepts `.pdf` files up to 25 MB and 1,000 pages.
Encrypted PDFs are not supported. Configure allowed browser origins with the
comma-separated `PAPERMIND_WEB_ORIGINS` environment variable.

## Tests

```powershell
pytest
```

This is the initial processing API only. Authentication, durable document
storage, authorization, and isolated PDF processing are not implemented yet.
