from fastapi.testclient import TestClient

from app.main import app
from tests.test_pdf_inspection import make_pdf

client = TestClient(app)


def test_health_check() -> None:
    response = client.get("/api/v1/health")

    assert response.status_code == 200
    assert response.json() == {"status": "ok"}


def test_inspect_endpoint_returns_pdf_report() -> None:
    response = client.post(
        "/api/v1/pdf/inspect",
        files={"file": ("sample.pdf", make_pdf(), "application/pdf")},
    )

    assert response.status_code == 200
    payload = response.json()
    assert payload["file_name"] == "sample.pdf"
    assert payload["page_count"] == 1
    assert payload["metadata"]["title"] == "Sample PDF"


def test_inspect_endpoint_rejects_non_pdf_extension() -> None:
    response = client.post(
        "/api/v1/pdf/inspect",
        files={"file": ("sample.txt", b"not a PDF", "text/plain")},
    )

    assert response.status_code == 415


def test_inspect_endpoint_rejects_invalid_pdf_content() -> None:
    response = client.post(
        "/api/v1/pdf/inspect",
        files={"file": ("sample.pdf", b"not a PDF", "application/pdf")},
    )

    assert response.status_code == 415


def test_inspect_endpoint_enforces_upload_size_limit(monkeypatch) -> None:
    monkeypatch.setattr("app.main.MAX_UPLOAD_BYTES", 8)
    response = client.post(
        "/api/v1/pdf/inspect",
        files={"file": ("sample.pdf", b"%PDF-1234", "application/pdf")},
    )

    assert response.status_code == 413


def test_cors_exposes_download_filename_to_browser() -> None:
    response = client.post(
        "/api/v1/tools/pdf-to-text",
        headers={"Origin": "http://localhost:3000"},
        files={"file": ("sample.pdf", make_pdf(), "application/pdf")},
    )

    assert response.status_code == 200
    assert "Content-Disposition" in response.headers["access-control-expose-headers"]
