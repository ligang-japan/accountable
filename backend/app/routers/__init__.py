from contextlib import contextmanager

from ..db import get_engine


@contextmanager
def tx():
    """One transaction per request; committed before the response is sent."""
    with get_engine().begin() as conn:
        yield conn
