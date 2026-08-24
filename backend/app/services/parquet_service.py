import os
import io
import json
import math
import re
from typing import Any, Optional
from xml.sax.saxutils import escape as xml_escape
import pandas as pd
import pyarrow.parquet as pq
import duckdb

from app.utils.serialization import clean_value, serialize_rows, TABLE_CELL_MAX_CHARS

class ParquetService:
    @staticmethod
    def get_metadata(file_path: str, filename: str) -> dict[str, Any]:
        """
        Inspect Parquet metadata instantly using PyArrow ParquetFile.
        """
        if not os.path.exists(file_path):
            raise FileNotFoundError(f"File not found: {file_path}")

        file_size = os.path.getsize(file_path)
        pf = pq.ParquetFile(file_path)
        meta = pf.metadata
        schema = pf.schema_arrow

        columns_schema = []
        for i in range(len(schema.names)):
            field = schema.field(i)
            # PyArrow DataType string representation
            dtype_str = str(field.type)
            columns_schema.append({
                "name": field.name,
                "dtype": dtype_str,
                "nullable": field.nullable,
            })

        # Extract Row Group stats
        num_row_groups = meta.num_row_groups
        codecs = set()
        total_compressed = 0
        total_uncompressed = 0

        for rg_idx in range(num_row_groups):
            rg = meta.row_group(rg_idx)
            total_compressed += rg.total_byte_size
            # Calculate uncompressed size sum from columns if possible
            rg_uncompressed = sum(rg.column(col_i).total_uncompressed_size for col_i in range(rg.num_columns))
            total_uncompressed += rg_uncompressed
            for col_idx in range(rg.num_columns):
                codecs.add(rg.column(col_idx).compression)

        primary_codec = list(codecs)[0] if len(codecs) == 1 else (", ".join(sorted(codecs)) if codecs else "UNKNOWN")

        return {
            "filename": filename,
            "file_size": file_size,
            "rows": meta.num_rows,
            "columns": len(schema.names),
            "row_groups": num_row_groups,
            "created_by": meta.created_by or "Unknown",
            "format_version": meta.format_version or "1.0",
            "codec": primary_codec,
            "compressed_size": total_compressed,
            "uncompressed_size": total_uncompressed,
            "compression_ratio": round(total_uncompressed / max(file_size, 1), 2),
            "schema": columns_schema
        }

    @staticmethod
    def get_data(
        file_path: str,
        page: int = 1,
        page_size: int = 100,
        search: Optional[str] = None,
        sort_by: Optional[str] = None,
        sort_order: str = "asc",
        filters: Optional[dict[str, Any]] = None,
        columns: Optional[list[str]] = None,
    ) -> dict[str, Any]:
        """
        Server-side paginated reading using DuckDB for zero-copy streaming,
        search, filter, sort, and column projection.
        """
        conn = duckdb.connect(database=":memory:")

        escaped_path = file_path.replace("'", "''")

        cols_query = f"DESCRIBE SELECT * FROM read_parquet('{escaped_path}')"
        schema_df = conn.execute(cols_query).fetchdf()
        column_names = list(schema_df["column_name"])
        column_types = dict(zip(schema_df["column_name"], schema_df["column_type"]))

        # Project only requested columns (preserve requested order when valid)
        if columns:
            select_columns = [c for c in columns if c in column_names]
            if not select_columns:
                select_columns = column_names
        else:
            select_columns = column_names

        select_sql = ", ".join(
            f'"{c.replace(chr(34), chr(34) + chr(34))}"' for c in select_columns
        )

        where_clauses = []
        params = []

        # Global search still spans all columns so hidden columns remain searchable
        if search and search.strip():
            search_term = f"%{search.strip()}%"
            search_conditions = []
            for col in column_names:
                col_ref = f'"{col.replace(chr(34), chr(34) + chr(34))}"'
                search_conditions.append(f"CAST({col_ref} AS VARCHAR) ILIKE ?")
                params.append(search_term)
            if search_conditions:
                where_clauses.append(f"({' OR '.join(search_conditions)})")

        if filters:
            for col_name, filter_spec in filters.items():
                if col_name in column_names and isinstance(filter_spec, dict):
                    col_ref = f'"{col_name.replace(chr(34), chr(34) + chr(34))}"'
                    op = filter_spec.get("op", "").lower()
                    val = filter_spec.get("value")

                    if op == "eq" and val is not None:
                        where_clauses.append(f"{col_ref} = ?")
                        params.append(val)
                    elif op == "contains" and val:
                        where_clauses.append(f"CAST({col_ref} AS VARCHAR) ILIKE ?")
                        params.append(f"%{val}%")
                    elif op == "gte" and val is not None:
                        where_clauses.append(f"{col_ref} >= ?")
                        params.append(val)
                    elif op == "lte" and val is not None:
                        where_clauses.append(f"{col_ref} <= ?")
                        params.append(val)
                    elif op == "isnull":
                        where_clauses.append(f"{col_ref} IS NULL")
                    elif op == "notnull":
                        where_clauses.append(f"{col_ref} IS NOT NULL")

        where_sql = f" WHERE {' AND '.join(where_clauses)}" if where_clauses else ""

        count_sql = f"SELECT COUNT(*) FROM read_parquet('{escaped_path}'){where_sql}"
        total_rows = conn.execute(count_sql, params).fetchone()[0]

        order_sql = ""
        if sort_by and sort_by in column_names:
            sort_dir = "DESC" if str(sort_order).lower() == "desc" else "ASC"
            safe_sort_col = f'"{sort_by.replace(chr(34), chr(34) + chr(34))}"'
            order_sql = f" ORDER BY {safe_sort_col} {sort_dir} NULLS LAST"

        offset = max(0, (page - 1) * page_size)
        query_sql = (
            f"SELECT {select_sql} FROM read_parquet('{escaped_path}')"
            f"{where_sql}{order_sql} LIMIT {page_size} OFFSET {offset}"
        )

        df = conn.execute(query_sql, params).fetchdf()
        conn.close()

        raw_rows = df.to_dict(orient="records")
        clean_row_list = serialize_rows(raw_rows, max_str_len=TABLE_CELL_MAX_CHARS)

        total_pages = math.ceil(total_rows / page_size) if total_rows > 0 else 1

        return {
            "page": page,
            "page_size": page_size,
            "total_rows": total_rows,
            "total_pages": total_pages,
            "columns": select_columns,
            "all_columns": column_names,
            "rows": clean_row_list,
        }

    @staticmethod
    def get_column_stats(file_path: str, column_name: str) -> dict[str, Any]:
        """
        Calculate statistics for a single column lazily.
        """
        conn = duckdb.connect(database=":memory:")
        escaped_path = file_path.replace("'", "''")
        safe_col = f'"{column_name.replace('"', '""')}"'

        # Verify column exists
        cols_query = f"DESCRIBE SELECT * FROM read_parquet('{escaped_path}')"
        schema_df = conn.execute(cols_query).fetchdf()
        if column_name not in list(schema_df["column_name"]):
            conn.close()
            raise ValueError(f"Column '{column_name}' does not exist.")

        col_type = schema_df.loc[schema_df["column_name"] == column_name, "column_type"].values[0]

        # General count stats
        stats_sql = f"""
            SELECT 
                COUNT(*) AS total_count,
                COUNT({safe_col}) AS non_null_count,
                COUNT(*) - COUNT({safe_col}) AS null_count,
                COUNT(DISTINCT {safe_col}) AS distinct_count
            FROM read_parquet('{escaped_path}')
        """
        basic_stats = conn.execute(stats_sql).fetchdf().to_dict(orient="records")[0]

        min_val = None
        max_val = None
        mean_val = None

        # Calculate min, max, avg for numeric / timestamp / text types
        is_complex = any(t in col_type.upper() for t in ["STRUCT", "LIST", "MAP", "ARRAY"])
        if not is_complex:
            try:
                min_max_sql = f"""
                    SELECT 
                        MIN({safe_col}) AS min_val,
                        MAX({safe_col}) AS max_val
                    FROM read_parquet('{escaped_path}')
                """
                min_max_res = conn.execute(min_max_sql).fetchdf().to_dict(orient="records")[0]
                min_val = clean_value(min_max_res.get("min_val"))
                max_val = clean_value(min_max_res.get("max_val"))
            except Exception:
                pass

            try:
                mean_sql = f"SELECT AVG(TRY_CAST({safe_col} AS DOUBLE)) AS mean_val FROM read_parquet('{escaped_path}')"
                mean_res = conn.execute(mean_sql).fetchdf().to_dict(orient="records")[0]
                mean_val = clean_value(mean_res.get("mean_val"))
            except Exception:
                pass

        # Most frequent top 5 non-null values
        top_values = []
        if not is_complex:
            try:
                top_sql = f"""
                    SELECT {safe_col} AS value, COUNT(*) AS count
                    FROM read_parquet('{escaped_path}')
                    WHERE {safe_col} IS NOT NULL
                    GROUP BY {safe_col}
                    ORDER BY count DESC
                    LIMIT 5
                """
                top_df = conn.execute(top_sql).fetchdf()
                for row in top_df.to_dict(orient="records"):
                    top_values.append({
                        "value": clean_value(row["value"]),
                        "count": int(row["count"])
                    })
            except Exception:
                pass

        conn.close()

        total_count = int(basic_stats["total_count"])
        null_count = int(basic_stats["null_count"])
        return {
            "column_name": column_name,
            "data_type": col_type,
            "total_rows": total_count,
            "null_count": null_count,
            "null_pct": round((null_count / total_count) * 100, 2) if total_count else 0.0,
            "non_null_count": int(basic_stats["non_null_count"]),
            "distinct_count": int(basic_stats["distinct_count"]),
            "min": min_val,
            "max": max_val,
            "mean": mean_val,
            "top_values": top_values
        }

    @staticmethod
    def _xml_tag(name: str) -> str:
        """Sanitize a column name into a valid XML element tag."""
        tag = re.sub(r"[^a-zA-Z0-9_\-]", "_", str(name))
        if not tag or tag[0].isdigit():
            tag = f"col_{tag}"
        return tag

    @staticmethod
    def _escape_xml(value: Any) -> str:
        if value is None:
            return ""
        return xml_escape(str(value))

    @staticmethod
    def export_data(
        file_path: str,
        export_format: str = "csv",
        search: Optional[str] = None,
        sort_by: Optional[str] = None,
        sort_order: str = "asc",
        filters: Optional[dict[str, Any]] = None,
        columns: Optional[list[str]] = None,
        limit: int = 10000
    ) -> bytes:
        """
        Export filtered dataset in the requested format (up to limit rows).
        Supported: csv, tsv, json, ndjson, excel, xml, html, markdown, parquet
        """
        conn = duckdb.connect(database=":memory:")
        escaped_path = file_path.replace("'", "''")

        cols_query = f"DESCRIBE SELECT * FROM read_parquet('{escaped_path}')"
        schema_df = conn.execute(cols_query).fetchdf()
        column_names = list(schema_df["column_name"])

        if columns:
            select_columns = [c for c in columns if c in column_names]
            if not select_columns:
                select_columns = column_names
        else:
            select_columns = column_names

        select_sql = ", ".join(
            f'"{c.replace(chr(34), chr(34) + chr(34))}"' for c in select_columns
        )

        where_clauses = []
        params = []

        if search and search.strip():
            search_term = f"%{search.strip()}%"
            search_conditions = [
                f'CAST("{col.replace(chr(34), chr(34)+chr(34))}" AS VARCHAR) ILIKE ?'
                for col in column_names
            ]
            where_clauses.append(f"({' OR '.join(search_conditions)})")
            params.extend([search_term] * len(column_names))

        if filters:
            for col_name, filter_spec in filters.items():
                if col_name in column_names and isinstance(filter_spec, dict):
                    col_ref = f'"{col_name.replace(chr(34), chr(34)+chr(34))}"'
                    op = filter_spec.get("op", "").lower()
                    val = filter_spec.get("value")

                    if op == "eq" and val is not None:
                        where_clauses.append(f"{col_ref} = ?")
                        params.append(val)
                    elif op == "contains" and val:
                        where_clauses.append(f"CAST({col_ref} AS VARCHAR) ILIKE ?")
                        params.append(f"%{val}%")
                    elif op == "gte" and val is not None:
                        where_clauses.append(f"{col_ref} >= ?")
                        params.append(val)
                    elif op == "lte" and val is not None:
                        where_clauses.append(f"{col_ref} <= ?")
                        params.append(val)
                    elif op == "isnull":
                        where_clauses.append(f"{col_ref} IS NULL")
                    elif op == "notnull":
                        where_clauses.append(f"{col_ref} IS NOT NULL")

        where_sql = f" WHERE {' AND '.join(where_clauses)}" if where_clauses else ""

        order_sql = ""
        if sort_by and sort_by in column_names:
            sort_dir = "DESC" if str(sort_order).lower() == "desc" else "ASC"
            safe_sort_col = f'"{sort_by.replace(chr(34), chr(34)+chr(34))}"'
            order_sql = f" ORDER BY {safe_sort_col} {sort_dir} NULLS LAST"

        query_sql = (
            f"SELECT {select_sql} FROM read_parquet('{escaped_path}')"
            f"{where_sql}{order_sql} LIMIT {limit}"
        )
        df = conn.execute(query_sql, params).fetchdf()
        conn.close()

        fmt = export_format.lower()
        if fmt == "xlsx":
            fmt = "excel"

        # Cleaned row records for text/structured formats
        clean_rows = serialize_rows(df.to_dict(orient="records")) if fmt not in ("csv", "tsv", "excel", "parquet") else None

        if fmt == "json":
            return json.dumps(clean_rows, indent=2).encode("utf-8")

        if fmt == "ndjson":
            lines = [json.dumps(row, separators=(",", ":")) for row in clean_rows]
            return ("\n".join(lines) + ("\n" if lines else "")).encode("utf-8")

        if fmt == "csv":
            output = io.StringIO()
            df.to_csv(output, index=False)
            return output.getvalue().encode("utf-8")

        if fmt == "tsv":
            output = io.StringIO()
            df.to_csv(output, index=False, sep="\t")
            return output.getvalue().encode("utf-8")

        if fmt == "excel":
            buffer = io.BytesIO()
            with pd.ExcelWriter(buffer, engine="openpyxl") as writer:
                df.to_excel(writer, index=False, sheet_name="export")
            return buffer.getvalue()

        if fmt == "parquet":
            buffer = io.BytesIO()
            df.to_parquet(buffer, index=False, engine="pyarrow")
            return buffer.getvalue()

        if fmt == "xml":
            parts = ['<?xml version="1.0" encoding="UTF-8"?>', "<dataset>"]
            for row in clean_rows:
                parts.append("  <row>")
                for key, value in row.items():
                    tag = ParquetService._xml_tag(key)
                    if value is None:
                        parts.append(f"    <{tag} />")
                    elif isinstance(value, (dict, list)):
                        parts.append(
                            f"    <{tag}>{ParquetService._escape_xml(json.dumps(value))}</{tag}>"
                        )
                    else:
                        parts.append(
                            f"    <{tag}>{ParquetService._escape_xml(value)}</{tag}>"
                        )
                parts.append("  </row>")
            parts.append("</dataset>")
            return "\n".join(parts).encode("utf-8")

        if fmt == "html":
            headers = "".join(
                f"<th>{ParquetService._escape_xml(c)}</th>" for c in column_names
            )
            body_rows = []
            for row in clean_rows:
                cells = []
                for col in column_names:
                    val = row.get(col)
                    if isinstance(val, (dict, list)):
                        val = json.dumps(val)
                    cells.append(f"<td>{ParquetService._escape_xml(val)}</td>")
                body_rows.append(f"<tr>{''.join(cells)}</tr>")
            html = f"""<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>Parquet Export</title>
  <style>
    body {{ font-family: ui-sans-serif, system-ui, sans-serif; margin: 24px; color: #111; }}
    h1 {{ font-size: 18px; margin-bottom: 12px; }}
    table {{ border-collapse: collapse; width: 100%; font-size: 13px; }}
    th, td {{ border: 1px solid #ddd; padding: 6px 10px; text-align: left; vertical-align: top; }}
    th {{ background: #f4f4f5; font-weight: 600; position: sticky; top: 0; }}
    tr:nth-child(even) {{ background: #fafafa; }}
  </style>
</head>
<body>
  <h1>Exported dataset ({len(clean_rows):,} rows)</h1>
  <table>
    <thead><tr>{headers}</tr></thead>
    <tbody>
      {chr(10).join(body_rows)}
    </tbody>
  </table>
</body>
</html>
"""
            return html.encode("utf-8")

        if fmt == "markdown":
            if not column_names:
                return b""
            header = "| " + " | ".join(str(c) for c in column_names) + " |"
            sep = "| " + " | ".join("---" for _ in column_names) + " |"
            lines = [header, sep]
            for row in clean_rows:
                cells = []
                for col in column_names:
                    val = row.get(col)
                    if val is None:
                        cells.append("")
                    elif isinstance(val, (dict, list)):
                        cells.append(json.dumps(val).replace("|", "\\|"))
                    else:
                        cells.append(str(val).replace("|", "\\|").replace("\n", " "))
                lines.append("| " + " | ".join(cells) + " |")
            return ("\n".join(lines) + "\n").encode("utf-8")

        raise ValueError(f"Unsupported export format: {export_format}")
