import pytest
from fastapi.testclient import TestClient

from app.main import app
from app.services import pdf_worker
from app.services.pdf_merge_split import split_pdf
from app.services.pdf_tools import PDFToolError, pdf_to_text
from app.services.pdf_worker import (
    PDFWorkerTimeoutError,
    _run_in_child,
)
from tests.test_pdf_inspection import make_pdf

client = TestClient(app)


def test_worker_returns_result_from_child_process() -> None:
    text = _run_in_child(pdf_to_text, (make_pdf(),))

    assert b"Page 1" in text


def test_worker_reraises_pdf_errors_with_their_type() -> None:
    with pytest.raises(PDFToolError):
        _run_in_child(split_pdf, (make_pdf(1), "5"))


def test_worker_stops_jobs_past_the_time_limit(monkeypatch: pytest.MonkeyPatch) -> None:
    # Starting a fresh interpreter takes far longer than one millisecond.
    monkeypatch.setattr(pdf_worker, "PDF_WORKER_TIMEOUT_SECONDS", 0.001)

    with pytest.raises(PDFWorkerTimeoutError):
        _run_in_child(pdf_to_text, (make_pdf(),))


def test_endpoint_returns_503_when_processing_times_out(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr(pdf_worker, "PDF_WORKER_TIMEOUT_SECONDS", 0.001)

    response = client.post(
        "/api/v1/pdf/inspect",
        files={"file": ("sample.pdf", make_pdf(), "application/pdf")},
    )

    assert response.status_code == 503
    assert "took too long" in response.json()["detail"]
