"""Request correlation and log setup. Logs never include uploaded file contents."""

import logging
import os
import re
import uuid
from contextvars import ContextVar

REQUEST_ID_PATTERN = re.compile(r"[A-Za-z0-9._-]{1,64}")

request_id_var: ContextVar[str] = ContextVar("request_id", default="-")


def new_request_id(incoming: str | None) -> str:
    """Keep a well-formed ID from the caller so logs can be joined; otherwise generate one."""
    if incoming and REQUEST_ID_PATTERN.fullmatch(incoming):
        return incoming
    return uuid.uuid4().hex


def configure_logging() -> None:
    """Send API logs to stderr, tagged with the request ID. Safe to call more than once."""
    root = logging.getLogger()
    if any(getattr(handler, "_papermind", False) for handler in root.handlers):
        return

    base_factory = logging.getLogRecordFactory()

    def record_factory(*args: object, **kwargs: object) -> logging.LogRecord:
        record = base_factory(*args, **kwargs)  # type: ignore[arg-type]
        record.request_id = request_id_var.get()
        return record

    logging.setLogRecordFactory(record_factory)

    handler = logging.StreamHandler()
    handler.setFormatter(
        logging.Formatter("%(asctime)s %(levelname)s %(name)s request_id=%(request_id)s %(message)s")
    )
    handler._papermind = True  # type: ignore[attr-defined]
    root.addHandler(handler)
    root.setLevel(os.getenv("LOG_LEVEL", "INFO").upper())
