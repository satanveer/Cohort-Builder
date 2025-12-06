import csv
import json
import os
import sqlite3
from pathlib import Path
from typing import Dict, List, Tuple

BASE_DIR = Path(__file__).resolve().parent.parent
DEFAULT_DB_PATH = BASE_DIR / "cohort.db"
DEFAULT_DATA_DIR = BASE_DIR / "dbfiles"
SCHEMA_METADATA_PATH = Path(__file__).resolve().parent / "schema_metadata.json"

TYPE_NUMBER = "number"
TYPE_STRING = "string"
TYPE_BOOLEAN = "boolean"


def infer_cell_type(value: str) -> str:
    """Infer a single cell's primitive type."""
    if value is None or value == "":
        return TYPE_STRING
    lower = value.lower()
    if lower in {"true", "false"}:
        return TYPE_BOOLEAN
    try:
        int(value)
        return TYPE_NUMBER
    except ValueError:
        pass
    try:
        float(value)
        return TYPE_NUMBER
    except ValueError:
        pass
    return TYPE_STRING


def infer_column_type(values: List[str]) -> str:
    """Infer the dominant type for a column from its values."""
    seen_numbers = True
    seen_boolean = True
    saw_non_empty = False
    for v in values:
        if v in (None, ""):
            continue
        saw_non_empty = True
        cell_type = infer_cell_type(v)
        if cell_type != TYPE_NUMBER:
            seen_numbers = False
        if cell_type != TYPE_BOOLEAN:
            seen_boolean = False
    if saw_non_empty and seen_numbers:
        return TYPE_NUMBER
    if saw_non_empty and seen_boolean:
        return TYPE_BOOLEAN
    return TYPE_STRING


def sqlite_type_from_generic(generic: str) -> str:
    if generic == TYPE_NUMBER:
        return "REAL"
    if generic == TYPE_BOOLEAN:
        return "INTEGER"
    return "TEXT"


def read_csv_headers_and_types(csv_path: Path) -> Tuple[List[str], Dict[str, str], List[Dict[str, str]]]:
    """Return headers, generic type map, and row data for type inference."""
    with csv_path.open("r", newline="", encoding="utf-8") as f:
        reader = csv.DictReader(f)
        headers = reader.fieldnames or []
        samples: Dict[str, List[str]] = {h: [] for h in headers}
        rows = []
        for row in reader:
            rows.append(row)
            for h in headers:
                samples[h].append(row.get(h, ""))
        inferred: Dict[str, str] = {}
        for h in headers:
            inferred[h] = infer_column_type(samples[h])
    return headers, inferred, rows


def create_table(conn: sqlite3.Connection, table: str, headers: List[str], types: Dict[str, str]) -> None:
    cols = []
    for h in headers:
        sqlite_type = sqlite_type_from_generic(types[h])
        cols.append(f'"{h}" {sqlite_type}')
    ddl = f'CREATE TABLE IF NOT EXISTS {table} ({", ".join(cols)})'
    conn.execute(f'DROP TABLE IF EXISTS {table}')
    conn.execute(ddl)


def insert_rows(conn: sqlite3.Connection, table: str, headers: List[str], rows: List[Dict[str, str]]) -> None:
    placeholders = ", ".join(["?"] * len(headers))
    col_list = ", ".join([f'"{h}"' for h in headers])
    sql = f"INSERT INTO {table} ({col_list}) VALUES ({placeholders})"
    values = []
    for row in rows:
        record = []
        for h in headers:
            record.append(row.get(h))
        values.append(record)
    conn.executemany(sql, values)
    conn.commit()


def build_schema_metadata(tables: Dict[str, Dict[str, str]]) -> Dict[str, List[Dict[str, str]]]:
    return {table: [{"name": col, "type": tables[table][col]} for col in tables[table]] for table in tables}


def locate_csv(data_dir: Path, prefix: str) -> Path:
    matches = list(data_dir.glob(f"{prefix}*.csv"))
    if not matches:
        raise FileNotFoundError(f"Could not find CSV starting with '{prefix}' in {data_dir}")
    return matches[0]


def main(db_path: Path = DEFAULT_DB_PATH, data_dir: Path = DEFAULT_DATA_DIR) -> None:
    data_dir = data_dir.resolve()
    db_path = db_path.resolve()
    patient_csv = locate_csv(data_dir, "patient")
    sample_csv = locate_csv(data_dir, "sample")

    conn = sqlite3.connect(db_path)
    conn.row_factory = sqlite3.Row

    schema_types: Dict[str, Dict[str, str]] = {}

    for table_name, csv_path in [("patient", patient_csv), ("sample", sample_csv)]:
        headers, inferred_types, rows = read_csv_headers_and_types(csv_path)
        schema_types[table_name] = inferred_types
        create_table(conn, table_name, headers, inferred_types)
        insert_rows(conn, table_name, headers, rows)

    metadata = build_schema_metadata(schema_types)
    SCHEMA_METADATA_PATH.write_text(json.dumps(metadata, indent=2), encoding="utf-8")
    print(f"Created database at {db_path}")
    print(f"Wrote schema metadata to {SCHEMA_METADATA_PATH}")


if __name__ == "__main__":
    env_db = os.getenv("DB_PATH")
    env_data = os.getenv("DATA_DIR")
    
    # Resolve relative paths against BASE_DIR, not CWD
    if env_db:
        db_path = Path(env_db)
        if not db_path.is_absolute():
            db_path = BASE_DIR / env_db
    else:
        db_path = DEFAULT_DB_PATH
    
    if env_data:
        data_dir = Path(env_data)
        if not data_dir.is_absolute():
            data_dir = BASE_DIR / env_data
    else:
        data_dir = DEFAULT_DATA_DIR
    
    main(db_path, data_dir)
