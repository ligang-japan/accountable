"""FastAPI app. Everything lives under /api; Vite proxies it in development."""

from contextlib import asynccontextmanager

from fastapi import APIRouter, FastAPI
from starlette.middleware.trustedhost import TrustedHostMiddleware

from .db import ensure_database
from .routers import activities, contacts, dashboard, deals, follow_ups, organizations


@asynccontextmanager
async def lifespan(_app: FastAPI):
    ensure_database()
    yield


app = FastAPI(title="Accountable", lifespan=lifespan)
# Only answer requests addressed to this computer, so a web page can't reach the
# API through DNS rebinding. "testserver" is the host FastAPI's TestClient uses.
app.add_middleware(TrustedHostMiddleware, allowed_hosts=["127.0.0.1", "localhost", "testserver"])
api = APIRouter(prefix="/api")


@api.get("/health")
def health():
    return {"status": "ok"}


for module in (organizations, contacts, deals, activities, follow_ups, dashboard):
    api.include_router(module.router)

app.include_router(api)
