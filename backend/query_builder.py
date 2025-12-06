from typing import Any, Dict, List, Tuple

ALLOWED_OPS = {
    "number": {">", ">=", "<", "<=", "=", "BETWEEN", "IN"},
    "string": {"=", "!=", "CONTAINS", "STARTS_WITH", "ENDS_WITH", "IN"},
    "date": {">", ">=", "<", "<=", "BETWEEN"},
    "boolean": {"="},
}

TABLE_ALIASES = {"patient": "p", "sample": "s"}


class InvalidCondition(Exception):
    pass


def get_column_type(schema_metadata: Dict[str, List[Dict[str, str]]], table: str, column: str) -> str:
    if table not in schema_metadata:
        raise InvalidCondition(f"Unknown table: {table}")
    for col in schema_metadata[table]:
        if col["name"] == column:
            return col["type"]
    raise InvalidCondition(f"Unknown column {column} for table {table}")


def validate_operator(col_type: str, operator: str) -> None:
    allowed = ALLOWED_OPS.get(col_type, set())
    if operator not in allowed:
        raise InvalidCondition(f"Operator {operator} not allowed for type {col_type}")


def build_snippet(table: str, column: str, operator: str, value: Any) -> Tuple[str, List[Any]]:
    alias = TABLE_ALIASES[table]
    col_expr = f'{alias}."{column}"'
    params: List[Any] = []
    op = operator.upper()
    if op == "BETWEEN":
        if not isinstance(value, (list, tuple)) or len(value) != 2:
            raise InvalidCondition("BETWEEN requires two values")
        params.extend(value)
        return f"{col_expr} BETWEEN ? AND ?", params
    if op == "IN":
        if not isinstance(value, (list, tuple)):
            raise InvalidCondition("IN requires a list")
        placeholders = ", ".join(["?"] * len(value))
        params.extend(value)
        return f"{col_expr} IN ({placeholders})", params
    if op == "CONTAINS":
        params.append(f"%{value}%")
        return f"{col_expr} LIKE ?", params
    if op == "STARTS_WITH":
        params.append(f"{value}%")
        return f"{col_expr} LIKE ?", params
    if op == "ENDS_WITH":
        params.append(f"%{value}")
        return f"{col_expr} LIKE ?", params
    if op in {">", ">=", "<", "<=", "=", "!="}:
        params.append(value)
        return f"{col_expr} {op} ?", params
    raise InvalidCondition(f"Unsupported operator {operator}")


def build_join_sql(
    filters_payload: Dict[str, Any],
    page: int,
    page_size: int,
    schema_metadata: Dict[str, List[Dict[str, str]]],
) -> Dict[str, Any]:
    conditions: List[Dict[str, Any]] = filters_payload.get("conditions", [])
    logical_operator = filters_payload.get("logical_operator", "AND")

    snippets: List[str] = []
    params: List[Any] = []

    for cond in conditions:
        table = cond.get("table")
        column = cond.get("column")
        operator = cond.get("operator")
        value = cond.get("value")

        col_type = get_column_type(schema_metadata, table, column)
        validate_operator(col_type, operator)
        snippet, snippet_params = build_snippet(table, column, operator, value)
        snippets.append(snippet)
        params.extend(snippet_params)

    where_clause = ""
    if snippets:
        joiner = f" {logical_operator} "
        where_clause = "WHERE " + joiner.join(snippets)

    base_select = (
        "SELECT p.*, s.*, 1.0 as match_confidence "
        "FROM patient p JOIN sample s ON p.patient_id = s.patient_id "
    )

    sql = base_select + where_clause + " ORDER BY match_confidence DESC LIMIT ? OFFSET ?"

    offset = max(page - 1, 0) * page_size
    params_with_pagination = params + [page_size, offset]

    count_sql = "SELECT COUNT(DISTINCT p.patient_id) FROM patient p JOIN sample s ON p.patient_id = s.patient_id "
    if where_clause:
        count_sql += where_clause
    count_params = params.copy()

    return {
        "sql": sql,
        "params": params_with_pagination,
        "count_sql": count_sql,
        "count_params": count_params,
    }
