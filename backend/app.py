import math
import os
from typing import Any, Dict, List

from dotenv import load_dotenv
from flask import Flask, jsonify, request
from flask_cors import CORS

from db import fetch_all, fetch_scalar
from llm import get_filters_from_llm
from query_builder import build_join_sql, InvalidCondition
from schema import load_schema_metadata

load_dotenv()

app = Flask(__name__)
CORS(app, resources={r"/api/*": {"origins": "*"}})


def apply_clarifications(filters: Dict[str, Any], clarifications: List[Dict[str, Any]]) -> Dict[str, Any]:
    """Merge user clarifications into the filter conditions."""
    if not clarifications:
        return filters
    
    filled = []
    clarified_cols = {c.get("column") for c in clarifications}
    
    for cond in filters.get("conditions", []):
        if cond.get("value") is None and cond.get("column") in clarified_cols:
            for clar in clarifications:
                if clar.get("column") == cond.get("column"):
                    cond["value"] = clar.get("value")
                    if clar.get("operator"):
                        cond["operator"] = clar.get("operator")
                    if clar.get("table"):
                        cond["table"] = clar.get("table")
                    if clar.get("value_type"):
                        cond["value_type"] = clar.get("value_type")
        filled.append(cond)
    
    filters["conditions"] = filled
    filters["requires_clarification"] = False  # Mark as resolved
    return filters


def build_summary(rows: List[Dict[str, Any]], schema_metadata: Dict[str, List[Dict[str, str]]]) -> Dict[str, Any]:
    summary: Dict[str, Any] = {}
    patient_cols = {c["name"]: c for c in schema_metadata.get("patient", [])}
    age_col = None
    for name in patient_cols:
        if "age" in name:
            age_col = name
            break
    if age_col:
        ages = [float(r[age_col]) for r in rows if r.get(age_col) not in (None, "")]
        if ages:
            summary["age_min"] = min(ages)
            summary["age_max"] = max(ages)
            summary["age_avg"] = round(sum(ages) / len(ages), 2)
    if "gender" in patient_cols:
        counts: Dict[str, int] = {}
        for r in rows:
            g = r.get("gender") or "Unknown"
            counts[g] = counts.get(g, 0) + 1
        summary["gender_counts"] = counts
    return summary


# Evaluation hook stubs for future quality checks.
def gold_standard_cohort() -> List[str]:
    """Return a list of gold-standard patient_ids built via manual rules."""
    return []


def jaccard_similarity(a: List[str], b: List[str]) -> float:
    if not a and not b:
        return 1.0
    set_a, set_b = set(a), set(b)
    inter = len(set_a & set_b)
    union = len(set_a | set_b)
    return inter / union if union else 0.0


@app.route("/api/cohort", methods=["POST"])
def cohort():
    payload = request.get_json(force=True, silent=True) or {}
    user_query = payload.get("query", "")
    page = int(payload.get("page", 1))
    page_size = int(payload.get("pageSize", 20))
    clarifications = payload.get("clarifications", [])

    debug = {
        "user_query": user_query,
        "page": page,
        "page_size": page_size,
        "clarifications": clarifications,
        "llm_mode": "MOCK" if os.getenv("MOCK_LLM", "false").lower() == "true" else "GEMINI",
        "llm_model": os.getenv("GEMINI_MODEL", "N/A"),
    }

    schema_metadata = load_schema_metadata()
    conversation_state = {"clarifications": clarifications, "original_query": user_query}

    filters = get_filters_from_llm(user_query, schema_metadata, conversation_state)
    debug["llm_raw_response"] = filters
    filters = apply_clarifications(filters, clarifications)
    debug["filters_after_clarification"] = filters

    # Check if there are warnings about unsupported terms
    if filters.get("has_warnings"):
        debug["warnings"] = filters.get("warnings", [])
        warning_message = "\n".join(filters.get("warnings", []))
        return jsonify({"error": warning_message, "debug": debug}), 400

    if filters.get("requires_clarification"):
        debug["requires_clarification"] = True
        return jsonify(
            {
                "requires_clarification": True,
                "clarification_questions": filters.get("clarification_questions", []),
                "clarification_fields": filters.get("clarification_fields", []),
                "conversation_state": conversation_state,
                "debug": debug,
            }
        )

    try:
        sql_parts = build_join_sql(filters, page, page_size, schema_metadata)
        debug["sql"] = sql_parts["sql"]
        debug["sql_params"] = sql_parts["params"]
        debug["count_sql"] = sql_parts["count_sql"]
        debug["count_params"] = sql_parts["count_params"]
    except InvalidCondition as exc:
        debug["error"] = str(exc)
        return jsonify({"error": str(exc), "debug": debug}), 400

    total_patients = fetch_scalar(sql_parts["count_sql"], sql_parts["count_params"]) or 0
    debug["total_patients_from_count"] = total_patients
    
    rows = fetch_all(sql_parts["sql"], sql_parts["params"])
    debug["rows_returned"] = len(rows)
    debug["sample_row"] = rows[0] if rows else None

    summary = build_summary(rows, schema_metadata)
    total_pages = math.ceil(total_patients / page_size) if page_size else 1

    patients = sorted(rows, key=lambda r: r.get("match_confidence", 0), reverse=True)

    return jsonify(
        {
            "requires_clarification": False,
            "filters": filters.get("conditions", []),
            "logical_operator": filters.get("logical_operator", "AND"),
            "confidence_by_field": filters.get("confidence", {}),
            "sql": sql_parts["sql"],
            "total_patients": total_patients,
            "page": page,
            "pageSize": page_size,
            "total_pages": total_pages,
            "summary": summary,
            "patients": patients,
            "debug": debug,
        }
    )


@app.route("/health", methods=["GET"])
def health():
    return jsonify({"status": "ok"})


if __name__ == "__main__":
    port = int(os.getenv("PORT", "5003"))
    app.run(host="0.0.0.0", port=port, debug=True)
