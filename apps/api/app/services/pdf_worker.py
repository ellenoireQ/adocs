"""Run PDF processing in a child process with a time limit and an optional memory cap.

PyMuPDF work is CPU- and memory-heavy and can hang on malformed files. Running it inside
the API process would let one job stall or exhaust memory for every tenant, so each job
runs in a fresh child process that is terminated when it exceeds its time limit.
"""

import logging
import multiprocessing as mp
import os
import threading
import time
from collections.abc import Callable
from multiprocessing.connection import Connection
from typing import Any

from starlette.concurrency import run_in_threadpool

logger = logging.getLogger("papermind.pdf_worker")

try:  # POSIX only. Windows has no RLIMIT_AS, so the memory cap is skipped there.
    import resource
except ImportError:  # pragma: no cover - exercised on Windows only
    resource = None

PDF_WORKER_TIMEOUT_SECONDS = float(os.getenv("PDF_WORKER_TIMEOUT_SECONDS", "60"))
PDF_WORKER_MEMORY_MB = int(os.getenv("PDF_WORKER_MEMORY_MB", "2048"))
PDF_WORKER_CONCURRENCY = int(os.getenv("PDF_WORKER_CONCURRENCY", "2"))

# "spawn" gives each job a clean interpreter. Forking a multi-threaded server is unsafe.
_spawn = mp.get_context("spawn")
_slots = threading.BoundedSemaphore(max(1, PDF_WORKER_CONCURRENCY))


class PDFWorkerTimeoutError(RuntimeError):
    """The PDF job did not finish within PDF_WORKER_TIMEOUT_SECONDS."""


class PDFWorkerCrashedError(RuntimeError):
    """The worker exited without a result, for example after hitting the memory cap."""


def _child_main(
    conn: Connection, fn: Callable[..., Any], args: tuple[Any, ...], memory_bytes: int
) -> None:
    try:
        if memory_bytes and resource is not None:
            resource.setrlimit(resource.RLIMIT_AS, (memory_bytes, memory_bytes))
        outcome: tuple[bool, Any] = (True, fn(*args))
    except BaseException as exc:  # Report every failure, including PDF validation errors.
        outcome = (False, exc)
    try:
        conn.send(outcome)
    finally:
        conn.close()


def _run_in_child(fn: Callable[..., Any], args: tuple[Any, ...]) -> Any:
    with _slots:
        parent_conn, child_conn = _spawn.Pipe(duplex=False)
        process = _spawn.Process(
            target=_child_main,
            args=(child_conn, fn, args, PDF_WORKER_MEMORY_MB * 1024 * 1024),
            daemon=True,
        )
        process.start()
        child_conn.close()
        try:
            if not parent_conn.poll(PDF_WORKER_TIMEOUT_SECONDS):
                raise PDFWorkerTimeoutError("PDF processing took too long.")
            try:
                succeeded, payload = parent_conn.recv()
            except (EOFError, OSError) as exc:
                raise PDFWorkerCrashedError("PDF worker exited without a result.") from exc
        finally:
            parent_conn.close()
            if process.is_alive():
                process.terminate()
            process.join()

    if succeeded:
        return payload
    if isinstance(payload, MemoryError):
        raise PDFWorkerCrashedError("PDF processing ran out of memory.") from payload
    raise payload


async def run_pdf_job(fn: Callable[..., Any], *args: Any) -> Any:
    """Run a PDF service function in an isolated worker and return its result."""
    job = getattr(fn, "__name__", "pdf_job")
    started = time.perf_counter()
    outcome, level = "cancelled", logging.WARNING
    try:
        result = await run_in_threadpool(_run_in_child, fn, args)
    except PDFWorkerTimeoutError:
        outcome, level = "timeout", logging.WARNING
        raise
    except PDFWorkerCrashedError:
        outcome, level = "crashed", logging.ERROR
        raise
    except Exception as exc:  # Invalid or unsupported PDFs are expected client errors.
        outcome, level = f"rejected:{type(exc).__name__}", logging.INFO
        raise
    else:
        outcome, level = "ok", logging.INFO
        return result
    finally:
        logger.log(
            level,
            "pdf_job job=%s outcome=%s duration_ms=%s",
            job,
            outcome,
            round((time.perf_counter() - started) * 1000),
        )
