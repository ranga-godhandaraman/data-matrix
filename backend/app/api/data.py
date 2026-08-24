import os
import json
from typing import Optional
from fastapi import APIRouter, Query, Response
from app.models.responses import APIResponse
from app.services.parquet_service import ParquetService
from app.services.cache_service import (
    load_registry,
    save_registry,
    list_file_entries,
    touch_file_access,
    clear_all_uploads,
    session_summary,
)

router = APIRouter(prefix="/api/files", tags=["Data"])

EXPORT_MEDIA_TYPES = {
    "csv": ("text/csv", "csv"),
    "tsv": ("text/tab-separated-values", "tsv"),
    "json": ("application/json", "json"),
    "ndjson": ("application/x-ndjson", "ndjson"),
    "excel": ("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", "xlsx"),
    "xlsx": ("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", "xlsx"),
    "xml": ("application/xml", "xml"),
    "html": ("text/html", "html"),
    "markdown": ("text/markdown", "md"),
    "parquet": ("application/vnd.apache.parquet", "parquet"),
}


@router.get("", response_model=APIResponse)
async def list_files():
    return APIResponse.ok(list_file_entries())


@router.get("/session", response_model=APIResponse)
async def get_session():
    return APIResponse.ok(session_summary())


@router.delete("/session", response_model=APIResponse)
async def end_session():
    removed = clear_all_uploads()
    return APIResponse.ok({
        "message": "Session ended. Temporary files were removed.",
        "removed": removed,
    })


@router.get("/{file_id}/data", response_model=APIResponse)
async def get_file_data(
    file_id: str,
    page: int = Query(1, ge=1),
    page_size: int = Query(100, ge=10, le=500),
    search: Optional[str] = Query(None),
    sort_by: Optional[str] = Query(None),
    sort_order: str = Query("asc", regex="^(asc|desc)$"),
    filter_json: Optional[str] = Query(None, alias="filters"),
    columns: Optional[str] = Query(
        None,
        description="Comma-separated column names to project. Omit for all columns.",
    ),
):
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

    filters_dict = None
    if filter_json:
        try:
            filters_dict = json.loads(filter_json)
        except Exception:
            return APIResponse.fail(code="INVALID_FILTER", message="Filters parameter must be valid JSON.")

    columns_list = None
    if columns and columns.strip():
        columns_list = [c.strip() for c in columns.split(",") if c.strip()]

    try:
        data_page = ParquetService.get_data(
            file_path=file_path,
            page=page,
            page_size=page_size,
            search=search,
            sort_by=sort_by,
            sort_order=sort_order,
            filters=filters_dict,
            columns=columns_list,
        )
        return APIResponse.ok(data_page)
    except Exception as e:
        return APIResponse.fail(code="DATA_FETCH_ERROR", message=f"Failed to fetch table data: {str(e)}")


@router.get("/{file_id}/export")
async def export_file_data(
    file_id: str,
    format: str = Query(
        "csv",
        regex="^(csv|tsv|json|ndjson|excel|xlsx|xml|html|markdown|parquet)$",
    ),
    search: Optional[str] = Query(None),
    sort_by: Optional[str] = Query(None),
    sort_order: str = Query("asc", regex="^(asc|desc)$"),
    filter_json: Optional[str] = Query(None, alias="filters"),
    columns: Optional[str] = Query(None),
    limit: int = Query(10000, le=100000)
):
    registry = load_registry()
    if file_id not in registry:
        return Response(
            content="File not found or expired after inactivity. Upload it again to continue.",
            status_code=404
        )

    touched = touch_file_access(file_id)
    if not touched:
        return Response(
            content="File not found or expired after inactivity. Upload it again to continue.",
            status_code=404
        )

    file_info = touched
    file_path = file_info["file_path"]
    filename = file_info["filename"].rsplit(".", 1)[0]
    fmt = format.lower()

    filters_dict = None
    if filter_json:
        try:
            filters_dict = json.loads(filter_json)
        except Exception:
            pass

    columns_list = None
    if columns and columns.strip():
        columns_list = [c.strip() for c in columns.split(",") if c.strip()]

    try:
        content = ParquetService.export_data(
            file_path=file_path,
            export_format=fmt,
            search=search,
            sort_by=sort_by,
            sort_order=sort_order,
            filters=filters_dict,
            columns=columns_list,
            limit=limit
        )

        media_type, extension = EXPORT_MEDIA_TYPES[fmt]
        download_name = f"{filename}_export.{extension}"

        return Response(
            content=content,
            media_type=media_type,
            headers={
                "Content-Disposition": f'attachment; filename="{download_name}"'
            }
        )
    except Exception as e:
        return Response(content=f"Export error: {str(e)}", status_code=500)


@router.get("/{file_id}/heartbeat", response_model=APIResponse)
async def heartbeat(file_id: str):
    """Reset idle timer while the user is actively viewing a file."""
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
    return APIResponse.ok({
        "file_id": file_id,
        "expires_at": touched.get("expires_at"),
        "expires_in_seconds": touched.get("expires_in_seconds"),
        "idle_ttl_seconds": touched.get("idle_ttl_seconds"),
    })


@router.delete("/{file_id}", response_model=APIResponse)
async def delete_file(file_id: str):
    registry = load_registry()
    if file_id not in registry:
        return APIResponse.fail(
            code="FILE_NOT_FOUND",
            message="File not found or expired after inactivity. Upload it again to continue."
        )

    file_info = registry[file_id]
    file_path = file_info["file_path"]

    if os.path.exists(file_path):
        try:
            os.remove(file_path)
        except Exception:
            pass

    del registry[file_id]
    save_registry(registry)

    return APIResponse.ok({"message": "File deleted successfully", "file_id": file_id})
