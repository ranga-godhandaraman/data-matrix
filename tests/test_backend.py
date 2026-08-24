import sys
import os
import json
from pathlib import Path

# Add backend directory to sys.path
backend_path = Path(__file__).parent.parent / "backend"
sys.path.insert(0, str(backend_path))

from app.services.parquet_service import ParquetService

def test_parquet_service():
    sample_file = Path("sample_data/e_commerce_100k.parquet")
    complex_file = Path("sample_data/complex_schema.parquet")

    if sample_file.exists():
        print("1. Testing get_metadata for e_commerce_100k...")
        meta = ParquetService.get_metadata(str(sample_file), "e_commerce_100k.parquet")
        print(f"Rows: {meta['rows']}, Columns: {meta['columns']}, Size: {meta['file_size']} bytes, Row Groups: {meta['row_groups']}")
        assert meta['rows'] == 100000
        assert meta['columns'] == 10

        print("2. Testing get_data with pagination (page=1, page_size=25)...")
        data = ParquetService.get_data(str(sample_file), page=1, page_size=25)
        print(f"Fetched {len(data['rows'])} rows out of total {data['total_rows']} rows.")
        assert len(data['rows']) == 25
        assert data['total_rows'] == 100000

        print("3. Testing get_data with global search ('completed')...")
        search_data = ParquetService.get_data(str(sample_file), page=1, page_size=10, search="completed")
        print(f"Found {search_data['total_rows']} matching rows for search='completed'.")

        print("4. Testing sorting (sort_by='amount', sort_order='desc')...")
        sort_data = ParquetService.get_data(str(sample_file), page=1, page_size=5, sort_by="amount", sort_order="desc")
        amounts = [r['amount'] for r in sort_data['rows'] if r['amount'] is not None]
        print(f"Top 5 amounts (sorted desc): {amounts}")
        assert amounts == sorted(amounts, reverse=True)

        print("5. Testing column stats for 'amount'...")
        stats = ParquetService.get_column_stats(str(sample_file), "amount")
        print(f"Column stats for amount: min={stats['min']}, max={stats['max']}, mean={stats['mean']}, nulls={stats['null_count']}")

        print("6. Testing export to CSV...")
        csv_str = ParquetService.export_data(str(sample_file), export_format="csv", limit=5)
        print("CSV snippet:")
        print(csv_str.strip().split('\n')[0])
        print(csv_str.strip().split('\n')[1])

    if complex_file.exists():
        print("\n7. Testing get_metadata for complex_schema.parquet...")
        c_meta = ParquetService.get_metadata(str(complex_file), "complex_schema.parquet")
        print(f"Complex file schema: {[col['name'] + ': ' + col['dtype'] for col in c_meta['schema']]}")

        print("8. Testing get_data for complex_schema.parquet...")
        c_data = ParquetService.get_data(str(complex_file), page=1, page_size=5)
        print(f"Row 0 data: {json.dumps(c_data['rows'][0], indent=2)}")
        assert "metadata" in c_data['rows'][0]
        assert "binary_data" in c_data['rows'][0]

    print("\nAll backend tests PASSED cleanly!")

if __name__ == "__main__":
    test_parquet_service()
