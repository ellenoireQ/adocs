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
  Pages containing only scanned images are OCR-processed into editable text.
- `POST /api/v1/pdf/compress` - upload a PDF as multipart field `file`, optionally
  set `profile` to `balanced` or `strong`, and download an optimized PDF. Image
  compression can reduce image detail; text and vector content are retained.

PDF endpoints accept `.pdf` files up to 25 MB and 1,000 pages. Encrypted
PDFs are not supported. Uploaded files are processed in memory and are not stored.
Conversion approximates page dimensions and the
position, size, and basic styling of extracted text and images; exact layout
fidelity is not guaranteed. OCR runs only on pages with images and no selectable
text, supports English and Indonesian, and is limited to 100 scanned pages per
conversion. Install Tesseract OCR with the `eng` and `ind` language data and make
the executable available on `PATH`; set `TESSDATA_PREFIX` if the language data
is outside its default location. Scanned pages remain images if OCR finds no
text. Configure allowed browser origins with the
comma-separated `PAPERMIND_WEB_ORIGINS` environment variable.

Every PDF job runs in a separate worker process. Configure its limits with:

- `PDF_WORKER_TIMEOUT_SECONDS` (default `60`): jobs past this time are stopped and return 503.
- `PDF_WORKER_MEMORY_MB` (default `2048`): address-space cap per job on Linux. Windows has no
  equivalent, so the cap is not enforced there.
- `PDF_WORKER_CONCURRENCY` (default `2`): maximum jobs running at once per API process.

## Logging

Logs go to stderr. Each request gets an `X-Request-ID` response header: a well-formed incoming
header is reused, otherwise an ID is generated. The same ID appears on the request log line and
on the `pdf_job` line for that request, so one failed upload can be traced end to end. Each
`pdf_job` line records `outcome` as `ok`, `timeout`, `crashed`, `rejected:<error>`, or `cancelled`.
Logs never include uploaded file contents.

- `LOG_LEVEL` (default `INFO`): standard Python log level.

## Tests

```powershell
pytest
```

This is the initial processing API only. Authentication, durable document
storage, authorization, and isolated PDF processing are not implemented yet.
