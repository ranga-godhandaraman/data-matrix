import asyncio
from contextlib import asynccontextmanager

import uvicorn
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.models.responses import APIResponse
from app.api.upload import router as upload_router
from app.api.metadata import router as metadata_router
from app.api.data import router as data_router
from app.services.cache_service import (
    purge_expired,
    PURGE_INTERVAL_SECONDS,
    CACHE_TTL_SECONDS,
)


async def _cache_purge_loop():
    """Background sweep: clear anonymous uploads older than the TTL."""
    while True:
        try:
            purged = await asyncio.to_thread(purge_expired)
            if purged:
                print(f"[cache] purged {purged} expired upload(s)")
        except Exception as exc:
            print(f"[cache] purge error: {exc}")
        await asyncio.sleep(PURGE_INTERVAL_SECONDS)


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Clear anything already past TTL on startup
    try:
        purged = purge_expired()
        if purged:
            print(f"[cache] startup purge removed {purged} expired upload(s)")
    except Exception as exc:
        print(f"[cache] startup purge error: {exc}")

    task = asyncio.create_task(_cache_purge_loop())
    yield
    task.cancel()
    try:
        await task
    except asyncio.CancelledError:
        pass


app = FastAPI(
    title="Parquet Visualizer API",
    description=(
        "High-performance, streaming REST backend for inspecting and exploring Parquet files. "
        f"Anonymous uploads are cleared after {CACHE_TTL_SECONDS // 60} minutes of inactivity "
        f"(warning at 5 minutes remaining)."
    ),
    version="1.0.0",
    lifespan=lifespan,
)

# Enable CORS for React Vite frontend development
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # For local desktop development
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    return JSONResponse(
        status_code=500,
        content=APIResponse.fail(
            code="INTERNAL_SERVER_ERROR",
            message=f"An unexpected backend error occurred: {str(exc)}"
        ).model_dump()
    )


app.include_router(upload_router)
app.include_router(metadata_router)
app.include_router(data_router)


@app.get("/health")
async def health_check():
    return {
        "status": "healthy",
        "service": "parquet-visualizer-backend",
        "cache_ttl_seconds": CACHE_TTL_SECONDS,
    }


if __name__ == "__main__":
    uvicorn.run("app.main:app", host="0.0.0.0", port=8000, reload=True)
