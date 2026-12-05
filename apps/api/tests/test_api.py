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


def _pdf_with_pages(pages: int) -> bytes:
    import fitz

    document = fitz.open()
    for _ in range(pages):
        document.new_page()
    data = document.tobytes()
    document.close()
    return data


def test_merge_split_merges_files_in_order() -> None:
    import fitz

    response = client.post(
        "/api/v1/tools/merge-split",
        files=[
            ("files", ("a.pdf", _pdf_with_pages(2), "application/pdf")),
            ("files", ("b.pdf", _pdf_with_pages(3), "application/pdf")),
        ],
        data={"ranges": ""},
    )

    assert response.status_code == 200
    assert response.headers["content-type"] == "application/pdf"
    assert response.headers["content-disposition"] == 'attachment; filename="a_merged.pdf"'
    merged = fitz.open(stream=response.content, filetype="pdf")
    assert merged.page_count == 5
    merged.close()


def test_merge_split_rejects_single_file_merge() -> None:
    response = client.post(
        "/api/v1/tools/merge-split",
        files=[("files", ("a.pdf", _pdf_with_pages(1), "application/pdf"))],
        data={"ranges": ""},
    )

    assert response.status_code == 422
    assert "at least two" in response.json()["detail"]


def test_merge_split_enforces_file_count_limit() -> None:
    response = client.post(
        "/api/v1/tools/merge-split",
        files=[("files", (f"{i}.pdf", _pdf_with_pages(1), "application/pdf")) for i in range(11)],
        data={"ranges": ""},
    )

    assert response.status_code == 413


def test_merge_split_splits_single_file_into_one_pdf_per_range() -> None:
    response = client.post(
        "/api/v1/tools/merge-split",
        files=[("files", ("doc.pdf", _pdf_with_pages(4), "application/pdf"))],
        data={"ranges": "1-2, 4"},
    )

    assert response.status_code == 200
    assert response.headers["content-type"] == "application/zip"
    assert response.headers["content-disposition"] == 'attachment; filename="doc_split.zip"'


def test_merge_split_returns_single_pdf_for_one_range() -> None:
    import fitz

    response = client.post(
        "/api/v1/tools/merge-split",
        files=[("files", ("doc.pdf", _pdf_with_pages(4), "application/pdf"))],
        data={"ranges": "2-3"},
    )

    assert response.status_code == 200
    assert response.headers["content-disposition"] == 'attachment; filename="doc_pages_2-3.pdf"'
    part = fitz.open(stream=response.content, filetype="pdf")
    assert part.page_count == 2
    part.close()


def test_merge_split_rejects_split_with_several_files() -> None:
    response = client.post(
        "/api/v1/tools/merge-split",
        files=[
            ("files", ("a.pdf", _pdf_with_pages(1), "application/pdf")),
            ("files", ("b.pdf", _pdf_with_pages(1), "application/pdf")),
        ],
        data={"ranges": "1"},
    )

    assert response.status_code == 422
