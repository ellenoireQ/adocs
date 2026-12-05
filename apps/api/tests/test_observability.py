import asyncio
import logging

import pytest
from fastapi.testclient import TestClient

from app.main import app
from app.services import pdf_worker
from app.services.pdf_tools import pdf_to_text
from tests.test_pdf_inspection import make_pdf

client = TestClient(app)


def test_response_gets_generated_request_id() -> None:
    response = client.get("/api/v1/health")

    assert len(response.headers["x-request-id"]) == 32


def test_well_formed_incoming_request_id_is_kept() -> None:
    response = client.get("/api/v1/health", headers={"X-Request-ID": "job-42.abc"})

    assert response.headers["x-request-id"] == "job-42.abc"


def test_malformed_incoming_request_id_is_replaced() -> None:
    response = client.get("/api/v1/health", headers={"X-Request-ID": "bad id with spaces"})

    assert response.headers["x-request-id"] != "bad id with spaces"
    assert len(response.headers["x-request-id"]) == 32


def test_request_log_line_carries_request_id(caplog: pytest.LogCaptureFixture) -> None:
    with caplog.at_level(logging.INFO, logger="papermind.request"):
        client.get("/api/v1/health", headers={"X-Request-ID": "trace-1"})

    records = [r for r in caplog.records if r.name == "papermind.request"]
    assert records
    assert records[-1].request_id == "trace-1"
    assert "path=/api/v1/health status=200" in records[-1].getMessage()


def test_pdf_job_outcome_is_logged(caplog: pytest.LogCaptureFixture) -> None:
    with caplog.at_level(logging.INFO, logger="papermind.pdf_worker"):
        asyncio.run(pdf_worker.run_pdf_job(pdf_to_text, make_pdf()))

    messages = [r.getMessage() for r in caplog.records if r.name == "papermind.pdf_worker"]
    assert any("job=pdf_to_text outcome=ok" in m for m in messages)


def test_pdf_job_timeout_is_logged_as_warning(
    caplog: pytest.LogCaptureFixture, monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.setattr(pdf_worker, "PDF_WORKER_TIMEOUT_SECONDS", 0.001)

    with caplog.at_level(logging.INFO, logger="papermind.pdf_worker"):
        with pytest.raises(pdf_worker.PDFWorkerTimeoutError):
            asyncio.run(pdf_worker.run_pdf_job(pdf_to_text, make_pdf()))

    timeouts = [r for r in caplog.records if "outcome=timeout" in r.getMessage()]
    assert timeouts
    assert timeouts[0].levelno == logging.WARNING
