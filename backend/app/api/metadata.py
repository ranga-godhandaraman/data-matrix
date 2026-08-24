from fastapi import APIRouter
from app.models.responses import APIResponse
from app.services.parquet_service import ParquetService
from app.services.cache_service import load_registry, touch_file_access, CACHE_TTL_SECONDS

router = APIRouter(prefix="/api/files", tags=["Metadata"])


@router.get("/{file_id}/metadata", response_model=APIResponse)
async def get_file_metadata(file_id: str):
    registry = load_registry()
    if file_id not in registry:
        return APIResponse.fail(
            code="FILE_NOT_FOUND",
            message="File not found or expired after inactivity. Upload it again to continue."
        )

    touched = touch_file_access(file_id)
    if not touched:
        return APIResponse.fail(
            code="FILE_NOT_FOUND",
            message="File not found or expired after inactivity. Upload it again to continue."
        )

    file_info = touched
    file_path = file_info["file_path"]

    try:
        metadata = ParquetService.get_metadata(file_path, file_info["filename"])
        metadata["file_id"] = file_id
        metadata["uploaded_at"] = file_info.get("uploaded_at")
        metadata["expires_at"] = file_info.get("expires_at")
        metadata["expires_in_seconds"] = file_info.get("expires_in_seconds")
        metadata["cache_ttl_seconds"] = CACHE_TTL_SECONDS
        metadata["idle_ttl_seconds"] = CACHE_TTL_SECONDS
        return APIResponse.ok(metadata)
    except Exception as e:
        return APIResponse.fail(code="METADATA_ERROR", message=f"Failed to read metadata: {str(e)}")


@router.get("/{file_id}/columns/{column_name}/stats", response_model=APIResponse)
async def get_column_stats(file_id: str, column_name: str):
    registry = load_registry()
    if file_id not in registry:
        return APIResponse.fail(
            code="FILE_NOT_FOUND",
            message="File not found or expired after inactivity. Upload it again to continue."
        )

    touched = touch_file_access(file_id)
    if not touched:
        return APIResponse.fail(
            code="FILE_NOT_FOUND",
            message="File not found or expired after inactivity. Upload it again to continue."
        )

    file_info = touched
    file_path = file_info["file_path"]

    try:
        stats = ParquetService.get_column_stats(file_path, column_name)
        return APIResponse.ok(stats)
    except ValueError as ve:
        return APIResponse.fail(code="INVALID_COLUMN", message=str(ve))
    except Exception as e:
        return APIResponse.fail(code="STATS_ERROR", message=f"Failed to compute column statistics: {str(e)}")
