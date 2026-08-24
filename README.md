# Parquet File Explorer

A modern, production-grade web application for uploading, inspecting, searching, filtering, and paginating `.parquet` files instantly in a rich developer-tool interface.

Designed for high performance over datasets ranging from small sample tables to **multi-gigabyte Parquet files with 10M+ rows**.

---

## 🌟 Key Features

* **High-Performance Parquet Engine:** Built on top of **PyArrow** for instant metadata extraction and **DuckDB** for zero-copy streaming, server-side pagination, global searching, and column sorting.
* **Large File Safety:** Never loads entire multi-gigabyte datasets into browser memory. All pagination, sorting, and filtering happen server-side.
* **Modern Developer Tool UI:** Clean dark/light theme (Linear/Vercel/Supabase aesthetic) with compact stats cards, sticky table headers, horizontal scrolling, and subtle borders.
* **Drag-and-Drop Uploader:** Accepts `.parquet` files with format validation (`PAR1` magic bytes check) and upload progress indicators.
* **Rich Data Type & NULL Serialization:** Native support for `int`, `float`, `bool`, `string`, `date`, `timestamp`, `decimal`, binary byte blobs, and complex nested types (`struct`, `list`, `map`).
* **Row Inspector Drawer:** Slide-out panel for inspecting complete row key-value data with formatted JSON viewers and copy-to-clipboard functionality.
* **Schema & Column Statistics:** Lazy calculation of `min`, `max`, `mean`, `null_count`, `distinct_count`, and top value frequency distributions.
* **Export Filtered Data:** One-click CSV and JSON exports for filtered results.

---

## 🛠️ Technology Stack

| Component | Technology | Purpose |
| :--- | :--- | :--- |
| **Frontend** | React 19 + Vite 6 | Fast SPA interface |
| **Styling** | Tailwind CSS v4 | Dark/Light mode theme, compact layout system |
| **Icons** | Lucide React | Modern developer UI icons |
| **Backend** | Python 3.12 + FastAPI | REST API framework |
| **Parquet Engine** | PyArrow + DuckDB | Parquet file inspection & streaming query engine |
| **Data Types** | NumPy + Pandas | Auxiliary type handling & conversions |

---

## 🏗️ Project Architecture

```text
parquet-visualizer/
├── backend/
│   ├── app/
│   │   ├── api/
│   │   │   ├── data.py          # GET /api/files/{id}/data & export
│   │   │   ├── metadata.py      # GET /api/files/{id}/metadata & stats
│   │   │   └── upload.py        # POST /api/upload
│   │   ├── models/
│   │   │   └── responses.py     # Standard API response envelope
│   │   ├── services/
│   │   │   └── parquet_service.py # PyArrow & DuckDB Parquet logic
│   │   ├── utils/
│   │   │   └── serialization.py # JSON serializer for PyArrow/NumPy types
│   │   └── main.py              # FastAPI app entrypoint
│   └── requirements.txt
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── ColumnStatsModal.jsx
│   │   │   ├── DataTable.jsx
│   │   │   ├── EmptyState.jsx
│   │   │   ├── ExportModal.jsx
│   │   │   ├── FileSummary.jsx
│   │   │   ├── FileUploader.jsx
│   │   │   ├── FilterToolbar.jsx
│   │   │   ├── Header.jsx
│   │   │   ├── LoadingState.jsx
│   │   │   ├── Pagination.jsx
│   │   │   ├── RowDetailDrawer.jsx
│   │   │   └── SchemaPanel.jsx
│   │   ├── hooks/
│   │   │   └── useParquet.js     # Central state management hook
│   │   ├── pages/
│   │   │   └── ParquetViewer.jsx # Main workspace page
│   │   ├── services/
│   │   │   └── api.js           # REST API client
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── package.json
│   └── vite.config.js
│
├── sample_data/
│   ├── generate_samples.py      # Synthetic Parquet dataset generator
│   ├── e_commerce_100k.parquet  # 100,000 row e-commerce sample file
│   └── complex_schema.parquet   # Struct, map, list, binary sample file
│
└── tests/
    └── test_backend.py          # Backend test script
```

---

## ⚡ Large File Handling Strategy

To handle multi-gigabyte files gracefully without memory bottlenecks:
1. **Metadata-First Inspection:** When a file is uploaded, PyArrow inspects the binary Parquet footer in `< 10ms` to read total rows, column schemas, compression codec, and row group counts without loading table data into RAM.
2. **Zero-Copy Streaming with DuckDB:** Data requests for table pages (25, 50, 100, 250, 500 rows) use DuckDB `read_parquet()` streaming with `LIMIT` and `OFFSET` pushdowns.
3. **Lazy Column Statistics:** Summary statistics (`min`, `max`, `mean`, distinct values) are computed only on-demand when requested by the user.

---

## 🚀 Installation & Running

### Prerequisites
* Python 3.10+
* Node.js v18+ and `npm`

### 1. Backend Setup

```bash
# Activate virtual environment or create one
python3 -m venv .venv
source .venv/bin/activate

# Install dependencies
pip install -r backend/requirements.txt

# Generate test Parquet datasets (Optional)
python sample_data/generate_samples.py

# Start FastAPI backend server
python -m uvicorn app.main:app --app-dir backend --host 127.0.0.1 --port 8000 --reload
```

The backend API will run at `http://127.0.0.1:8000`. API documentation is available at `http://127.0.0.1:8000/docs`.

### 2. Frontend Setup

In a separate terminal:

```bash
cd frontend

# Install node dependencies
npm install

# Start Vite React development server
npm run dev
```

Open your browser at `http://localhost:5173`.

---

## 📡 REST API Documentation

### `POST /api/upload`
Uploads a `.parquet` file. Validates extension and `PAR1` magic bytes header.
* **Request:** `multipart/form-data` with `file`
* **Response:**
  ```json
  {
    "success": true,
    "data": {
      "file_id": "uuid",
      "filename": "e_commerce_100k.parquet",
      "file_size": 3097339,
      "rows": 100000,
      "columns": 10,
      "row_groups": 4,
      "codec": "SNAPPY",
      "schema": [ ... ]
    },
    "error": null
  }
  ```

### `GET /api/files/{file_id}/metadata`
Returns detailed Parquet metadata and column schema definitions.

### `GET /api/files/{file_id}/data`
Returns paginated rows with server-side filtering, global search, and sorting.
* **Query Parameters:**
  * `page` (int, default: 1)
  * `page_size` (int: 25, 50, 100, 250, 500)
  * `search` (string, optional)
  * `sort_by` (string, optional)
  * `sort_order` (`asc` | `desc`)
  * `filters` (JSON string, optional)

### `GET /api/files/{file_id}/columns/{column_name}/stats`
Returns min, max, mean, null count, distinct count, and top 5 frequent value distributions for a column.

### `GET /api/files/{file_id}/export`
Exports filtered table data as CSV or JSON file stream.

---

## 🧪 Verification & Testing

To run the automated backend test suite:

```bash
source .venv/bin/activate
python tests/test_backend.py
```

To build the production frontend bundle:

```bash
cd frontend
npm run build
```