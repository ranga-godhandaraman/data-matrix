import os
import uuid
import shutil

from fastapi import APIRouter, UploadFile, File

from app.models.responses import APIResponse
from app.services.parquet_service import ParquetService
from app.services.cache_service import (
    UPLOAD_DIR,
    CACHE_TTL_SECONDS,
    load_registry,
    save_registry,
    utc_now_iso,
    enrich_entry,
)

router = APIRouter(prefix="/api", tags=["Upload"])


@router.post("/upload", response_model=APIResponse)
async def upload_file(file: UploadFile = File(...)):
    filename = file.filename or "file.parquet"
    if not filename.lower().endswith(".parquet"):
        return APIResponse.fail(
            code="UNSUPPORTED_FILE_TYPE",
            message="Unsupported file type. Please upload a Parquet (.parquet) file."
        )

    file_id = str(uuid.uuid4())
    dest_path = UPLOAD_DIR / f"{file_id}.parquet"

    try:
        with open(dest_path, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)

        with open(dest_path, "rb") as f:
            header = f.read(4)
            if header not in (b"PAR1", b"PA1"):
                os.remove(dest_path)
                return APIResponse.fail(
                    code="INVALID_PARQUET",
                    message="The uploaded file is not a valid Parquet file (missing PAR1 magic header)."
                )

        # Register immediately so background purge cannot treat this as an orphan
        now_iso = utc_now_iso()
        registry = load_registry(purge=False)
        registry[file_id] = {
            "file_id": file_id,
            "filename": filename,
            "file_path": str(dest_path),
            "file_size": dest_path.stat().st_size,
            "rows": None,
            "columns": None,
            "row_groups": None,
            "codec": None,
            "uploaded_at": now_iso,
            "last_accessed_at": now_iso,
            "status": "processing",
        }
        save_registry(registry)

        metadata = ParquetService.get_metadata(str(dest_path), filename)
        metadata["file_id"] = file_id

        registry_entry = {
            "file_id": file_id,
            "filename": filename,
            "file_path": str(dest_path),
            "file_size": metadata["file_size"],
            "rows": metadata["rows"],
            "columns": metadata["columns"],
            "row_groups": metadata["row_groups"],
            "codec": metadata["codec"],
            "uploaded_at": now_iso,
            "last_accessed_at": utc_now_iso(),
            "status": "ready",
        }
        registry = load_registry(purge=False)
        registry[file_id] = registry_entry
        save_registry(registry)

        enriched = enrich_entry(registry_entry)
        metadata["uploaded_at"] = enriched.get("uploaded_at")
        metadata["expires_at"] = enriched.get("expires_at")
        metadata["expires_in_seconds"] = enriched.get("expires_in_seconds")
        metadata["cache_ttl_seconds"] = CACHE_TTL_SECONDS
        metadata["idle_ttl_seconds"] = CACHE_TTL_SECONDS

        return APIResponse.ok(metadata)

    except Exception as e:
        if dest_path.exists():
            try:
                os.remove(dest_path)
            except Exception:
                pass
        try:
            registry = load_registry(purge=False)
            if file_id in registry:
                del registry[file_id]
                save_registry(registry)
        except Exception:
            pass
        return APIResponse.fail(
            code="PROCESSING_ERROR",
            message=f"Failed to process uploaded Parquet file: {str(e)}"
        )
