import json
from pathlib import Path
from typing import Dict, List

SCHEMA_METADATA_PATH = Path(__file__).resolve().parent / "schema_metadata.json"


def load_schema_metadata() -> Dict[str, List[Dict[str, str]]]:
    if not SCHEMA_METADATA_PATH.exists():
        raise FileNotFoundError(
            f"Schema metadata file not found at {SCHEMA_METADATA_PATH}. Run setup_db.py first."
        )
    with SCHEMA_METADATA_PATH.open("r", encoding="utf-8") as f:
        return json.load(f)
