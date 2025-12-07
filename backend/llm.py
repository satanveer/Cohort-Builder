import os
from typing import Any, Dict, List, Optional

from dotenv import load_dotenv

load_dotenv()

try:
    import google.generativeai as genai
except ImportError:  # pragma: no cover - optional during bootstrap
    genai = None  # type: ignore


DEFAULT_MODEL = os.getenv("GEMINI_MODEL", "gemini-1.5-flash")
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY")
MOCK_LLM = os.getenv("MOCK_LLM", "false").lower() == "true"


def _to_plain(obj: Any) -> Any:
    """Recursively convert SDK/Proto objects to plain Python types for JSON safety."""
    if isinstance(obj, dict):
        return {k: _to_plain(v) for k, v in obj.items()}
    if isinstance(obj, (list, tuple)):
        return [_to_plain(v) for v in obj]
    if hasattr(obj, '__iter__') and not isinstance(obj, (str, bytes, dict)):
        return [_to_plain(item) for item in obj]
    if hasattr(obj, 'to_dict'):
        return _to_plain(obj.to_dict())
    if hasattr(obj, 'to_json'):
        return _to_plain(obj.to_json())
    if hasattr(obj, '__int__'):
        try:
            return int(obj)
        except:
            pass
    if hasattr(obj, '__float__'):
        try:
            return float(obj)
        except:
            pass
    if hasattr(obj, '__str__') and type(obj).__module__.startswith('google'):
        return str(obj)
    return obj


def _build_tool_schema() -> Dict[str, Any]:
    return {
        "name": "build_cohort_filters",
        "description": "Return structured cohort filters and clarifications",
        "parameters": {
            "type": "object",
            "properties": {
                "conditions": {
                    "type": "array",
                    "items": {
                        "type": "object",
                        "properties": {
                            "table": {"type": "string", "enum": ["patient", "sample"]},
                            "column": {"type": "string"},
                            "operator": {"type": "string"},
                            "value": {"type": "string"},
                            "value_type": {"type": "string"},
                        },
                        "required": ["table", "column", "operator"],
                    },
                },
                "logical_operator": {
                    "type": "string",
                    "enum": ["AND", "OR"],
                },
                "requires_clarification": {"type": "boolean"},
                "clarification_questions": {
                    "type": "array",
                    "items": {"type": "string"},
                },
                "clarification_fields": {
                    "type": "array",
                    "items": {
                        "type": "object",
                        "properties": {
                            "column": {"type": "string"},
                            "question": {"type": "string"},
                            "suggested_options": {"type": "array", "items": {"type": "string"}},
                        },
                    },
                },
                "notes": {"type": "string"},
            },
            "required": ["conditions", "requires_clarification"],
        },
    }


def _schema_to_text(schema_metadata: Dict[str, List[Dict[str, str]]]) -> str:
    chunks = []
    for table, cols in schema_metadata.items():
        col_parts = [f"{c['name']} ({c['type']})" for c in cols]
        chunks.append(f"{table}: " + ", ".join(col_parts))
    return " | ".join(chunks)


def _build_prompts(user_query: str, schema_metadata: Dict[str, List[Dict[str, str]]], conversation_state: Dict[str, Any]):
    schema_text = _schema_to_text(schema_metadata)
    system_prompt = (
        "You are a Cohort Filter Builder. Given a free text request, return structured filters for ALL conditions mentioned. "
        "CRITICAL: Extract EVERY filter condition from the user query - demographics (gender, age, race, ethnicity), "
        "disease information (cohort, diagnosis), specimen details (type, stage), and any other mentioned criteria. "
        "Use only columns provided in schema_metadata. Never invent columns. "
        "Map common terms to actual database columns: "
        "- 'ethnicity' → self_reported_ethnicity (values: NON-HISPANIC, HISPANIC, UNKNOWN, DECLINED) "
        "- 'race' → self_reported_race (values: White, Black, Asian, etc.) "
        "- 'leukemia/leukamia' → cohort (use CONTAINS operator with 'leuk') "
        "- 'bone marrow aspirate' → specimen_type (sample table) "
        "- 'initial diagnosis' → disease_stage_at_specimen_collection (sample table) "
        "If the request is ambiguous, set requires_clarification to true and provide up to 3 questions. "
        "Operators must match the column types: numeric >, >=, <, <=, =, BETWEEN, IN; string =, !=, CONTAINS, STARTS_WITH, ENDS_WITH, IN; boolean =; date >, >=, <, <=, BETWEEN. "
        "Use conversation_state answers to fill any missing values. "
        "Return ALL conditions as a complete list, not just the first one you find."
    )
    user_prompt = (
        f"schema_metadata: {schema_text}\n"
        f"conversation_state: {conversation_state}\n"
        f"query: {user_query}"
    )
    return system_prompt, user_prompt


def _call_gemini(system_prompt: str, user_prompt: str, tool_schema: Dict[str, Any]) -> Dict[str, Any]:
    if genai is None:
        raise RuntimeError("google-generativeai package not installed")
    if not GEMINI_API_KEY:
        raise RuntimeError("GEMINI_API_KEY not set")

    genai.configure(api_key=GEMINI_API_KEY)
    model = genai.GenerativeModel(
        model_name=DEFAULT_MODEL,
        tools=[{"function_declarations": [tool_schema]}],
        system_instruction=system_prompt,
        generation_config={"temperature": 0},
    )

    response = model.generate_content(
        contents=[{"role": "user", "parts": [user_prompt]}]
    )

    for candidate in response.candidates or []:
        for part in candidate.content.parts:
            fc = getattr(part, "function_call", None)
            if fc and fc.name == "build_cohort_filters":
                return _to_plain(fc.args or {})
    raise RuntimeError("No tool output returned by Gemini")


def _mock_filters(user_query: str, schema_metadata: Dict[str, List[Dict[str, str]]], conversation_state: Dict[str, Any]) -> Dict[str, Any]:
    import re
    
    clarifications = conversation_state.get("clarifications") or []
    conditions: List[Dict[str, Any]] = []
    logical_operator = "AND"
    requires_clarification = False
    questions: List[str] = []
    fields: List[Dict[str, Any]] = []

    clarified_columns = set()
    
    for item in clarifications:
        col = item.get("column")
        val = item.get("value")
        clarified_columns.add(col)
        
        # Parse range values from clarification options
        
        if col == "age_at_diagnosis" and isinstance(val, str):
            if val == "18+":
                conditions.append({
                    "table": "patient",
                    "column": "age_at_diagnosis",
                    "operator": ">=",
                    "value": 18,
                    "value_type": "number",
                })
            elif val == "21+":
                conditions.append({
                    "table": "patient",
                    "column": "age_at_diagnosis",
                    "operator": ">=",
                    "value": 21,
                    "value_type": "number",
                })
            elif val == "18-65":
                conditions.append({
                    "table": "patient",
                    "column": "age_at_diagnosis",
                    "operator": ">=",
                    "value": 18,
                    "value_type": "number",
                })
                conditions.append({
                    "table": "patient",
                    "column": "age_at_diagnosis",
                    "operator": "<=",
                    "value": 65,
                    "value_type": "number",
                })
            elif val.startswith("under "):
                age = int(val.split()[1])
                conditions.append({
                    "table": "patient",
                    "column": "age_at_diagnosis",
                    "operator": "<",
                    "value": age,
                    "value_type": "number",
                })
            elif "-" in val:  # Generic range like "40-60", "45-65", "50-70", "0-18"
                parts = val.split("-")
                min_age = int(parts[0])
                max_age = int(parts[1])
                conditions.append({
                    "table": "patient",
                    "column": "age_at_diagnosis",
                    "operator": ">=",
                    "value": min_age,
                    "value_type": "number",
                })
                conditions.append({
                    "table": "patient",
                    "column": "age_at_diagnosis",
                    "operator": "<=",
                    "value": max_age,
                    "value_type": "number",
                })
            else:
                # Single age value
                conditions.append({
                    "table": item.get("table", "patient"),
                    "column": col,
                    "operator": item.get("operator", "="),
                    "value": int(val) if val.isdigit() else val,
                    "value_type": "number",
                })
        else:
            # Non-age clarifications - add as-is
            conditions.append({
                "table": item.get("table", "patient"),
                "column": col,
                "operator": item.get("operator", "="),
                "value": val,
                "value_type": item.get("value_type", "string"),
            })

    lowered = user_query.lower()
    
    # Check for unrecognized medical/lab terms that users might expect but aren't in our schema
    # Get all available columns from schema
    available_columns = set()
    for table_info in schema_metadata.get("tables", {}).values():
        available_columns.update(table_info.get("columns", {}).keys())
    
    # Common medical/lab terms that users might search for
    COMMON_MEDICAL_TERMS = {
        "wbc": "white blood cell count",
        "white blood cell": "white blood cell count",
        "platelet": "platelet count",
        "hemoglobin": "hemoglobin level",
        "blast": "blast percentage",
        "lab value": "laboratory values",
        "lab result": "laboratory results",
        "abnormal lab": "abnormal laboratory values",
    }
    
    # Detect unsupported medical terms
    detected_terms = []
    for term, description in COMMON_MEDICAL_TERMS.items():
        if term in lowered:
            detected_terms.append(description)
    
    # If unsupported terms found, return clear warning
    if detected_terms:
        terms_str = ", ".join(detected_terms)
        return {
            "conditions": conditions,
            "logical_operator": logical_operator,
            "requires_clarification": False,
            "has_warnings": True,
            "warnings": [
                f"❌ Cannot search by: {terms_str}",
                "This database does not contain individual lab values or test results.",
                "✅ Try searching by: age, gender, race, ethnicity, diagnosis type, ELN2017 risk category (Favorable/Intermediate/Adverse), or molecular markers (NPM1, FLT3, etc.)"
            ],
            "notes": "Query contains unsupported fields.",
        }
    
    # Define ambiguous terms that require clarification
    AMBIGUOUS_AGE_TERMS = {
        "elderly": {"column": "age_at_diagnosis", "question": "What minimum age do you mean by 'elderly'?", "options": [60, 65, 70]},
        "young": {"column": "age_at_diagnosis", "question": "What age range do you mean by 'young'?", "options": ["0-18", "18-35", "under 40"]},
        "middle-aged": {"column": "age_at_diagnosis", "question": "What age range do you mean by 'middle-aged'?", "options": ["40-60", "45-65", "50-70"]},
        "adult": {"column": "age_at_diagnosis", "question": "What age range for 'adult'?", "options": ["18-65", "18+", "21+"]},
    }
    
    AMBIGUOUS_DISEASE_TERMS = {
        "high risk": {"column": "eln2017_criteria", "question": "Which risk category for 'high risk'?", "options": ["Adverse", "IntermediateOrAdverse"]},
        "low risk": {"column": "eln2017_criteria", "question": "Which risk category for 'low risk'?", "options": ["Favorable", "FavorableOrIntermediate"]},
    }
    
    # Check for ambiguous age terms FIRST (before filling in values)
    for term, config in AMBIGUOUS_AGE_TERMS.items():
        if term in lowered and config["column"] not in clarified_columns:
            requires_clarification = True
            questions.append(f"You said '{term}'. {config['question']}")
            fields.append({
                "column": config["column"],
                "table": "patient",
                "question": config["question"],
                "suggested_options": config["options"],
            })
            clarified_columns.add(config["column"])
    
    for term, config in AMBIGUOUS_DISEASE_TERMS.items():
        if term in lowered and config["column"] not in clarified_columns:
            requires_clarification = True
            questions.append(f"You said '{term}'. {config['question']}")
            fields.append({
                "column": config["column"],
                "table": "sample",
                "question": config["question"],
                "suggested_options": config["options"],
            })
            clarified_columns.add(config["column"])
    
    # If clarification is needed, return early (don't fill in other filters yet)
    if requires_clarification:
        return {
            "conditions": conditions,
            "logical_operator": logical_operator,
            "requires_clarification": True,
            "clarification_questions": questions,
            "clarification_fields": fields,
            "notes": "Ambiguous terms detected - clarification needed",
        }
    
    # ONLY parse explicit filters if no clarification is needed
    # Parse gender filters
    if "female" in lowered or "women" in lowered:
        conditions.append({
            "table": "patient",
            "column": "gender",
            "operator": "=",
            "value": "Female",
            "value_type": "string",
        })
    elif "male" in lowered and "female" not in lowered:
        conditions.append({
            "table": "patient",
            "column": "gender",
            "operator": "=",
            "value": "Male",
            "value_type": "string",
        })
    
    # Parse explicit age filters (only if not ambiguous)
    between_match = re.search(r'between\s+(\d{1,3})\s+and\s+(\d{1,3})', lowered)
    if between_match:
        min_age = int(between_match.group(1))
        max_age = int(between_match.group(2))
        conditions.append({
            "table": "patient",
            "column": "age_at_diagnosis",
            "operator": ">=",
            "value": min_age,
            "value_type": "number",
        })
        conditions.append({
            "table": "patient",
            "column": "age_at_diagnosis",
            "operator": "<=",
            "value": max_age,
            "value_type": "number",
        })
    elif "above" in lowered or "over" in lowered or "older than" in lowered:
        age_match = re.search(r'(?:above|over|older than)\s+(\d{1,3})', lowered)
        if age_match:
            age = int(age_match.group(1))
            conditions.append({
                "table": "patient",
                "column": "age_at_diagnosis",
                "operator": ">",
                "value": age,
                "value_type": "number",
            })
    elif "below" in lowered or "under" in lowered or "younger than" in lowered:
        age_match = re.search(r'(?:below|under|younger than)\s+(\d{1,3})', lowered)
        if age_match:
            age = int(age_match.group(1))
            conditions.append({
                "table": "patient",
                "column": "age_at_diagnosis",
                "operator": "<",
                "value": age,
                "value_type": "number",
            })
    elif re.search(r'\b(?:age|aged)\s*=?\s*(\d{1,3})\b', lowered):
        age_match = re.search(r'\b(?:age|aged)\s*=?\s*(\d{1,3})\b', lowered)
        if age_match:
            age = int(age_match.group(1))
            conditions.append({
                "table": "patient",
                "column": "age_at_diagnosis",
                "operator": "=",
                "value": age,
                "value_type": "number",
            })
    
    # Parse ethnicity filters
    if "non-hispanic" in lowered or "non hispanic" in lowered or "not hispanic" in lowered:
        conditions.append({
            "table": "patient",
            "column": "self_reported_ethnicity",
            "operator": "=",
            "value": "NON-HISPANIC",
            "value_type": "string",
        })
    elif "hispanic" in lowered:
        conditions.append({
            "table": "patient",
            "column": "self_reported_ethnicity",
            "operator": "=",
            "value": "HISPANIC",
            "value_type": "string",
        })
    
    # Parse race filters
    if "black" in lowered or "african american" in lowered:
        conditions.append({
            "table": "patient",
            "column": "self_reported_race",
            "operator": "=",
            "value": "Black",
            "value_type": "string",
        })
    elif "white" in lowered or "caucasian" in lowered:
        conditions.append({
            "table": "patient",
            "column": "self_reported_race",
            "operator": "=",
            "value": "White",
            "value_type": "string",
        })
    elif "asian" in lowered:
        conditions.append({
            "table": "patient",
            "column": "self_reported_race",
            "operator": "=",
            "value": "Asian",
            "value_type": "string",
        })
    
    # Parse cohort waves
    if "waves3+4" in lowered or "waves 3+4" in lowered or "wave 3" in lowered or "wave 4" in lowered:
        conditions.append({
            "table": "patient",
            "column": "cohort",
            "operator": "=",
            "value": "Waves3+4",
            "value_type": "string",
        })
    elif "waves1+2" in lowered or "waves 1+2" in lowered or "wave 1" in lowered or "wave 2" in lowered:
        conditions.append({
            "table": "patient",
            "column": "cohort",
            "operator": "=",
            "value": "Waves1+2",
            "value_type": "string",
        })
    elif "both cohort" in lowered or "cohort both" in lowered:
        conditions.append({
            "table": "patient",
            "column": "cohort",
            "operator": "=",
            "value": "Both",
            "value_type": "string",
        })
    
    # Parse specific diagnosis types
    if "npm1" in lowered or "mutated npm1" in lowered:
        conditions.append({
            "table": "sample",
            "column": "specific_dx_at_inclusion",
            "operator": "CONTAINS",
            "value": "NPM1",
            "value_type": "string",
        })
    elif "promyelocytic" in lowered or "t(15;17)" in lowered or "pml-rara" in lowered:
        conditions.append({
            "table": "sample",
            "column": "specific_dx_at_inclusion",
            "operator": "CONTAINS",
            "value": "promyelocytic",
            "value_type": "string",
        })
    elif "inv(16)" in lowered or "cbfb-myh11" in lowered or "t(16;16)" in lowered:
        conditions.append({
            "table": "sample",
            "column": "specific_dx_at_inclusion",
            "operator": "CONTAINS",
            "value": "inv(16)",
            "value_type": "string",
        })
    elif "t(8;21)" in lowered or "runx1" in lowered:
        conditions.append({
            "table": "sample",
            "column": "specific_dx_at_inclusion",
            "operator": "CONTAINS",
            "value": "t(8;21)",
            "value_type": "string",
        })
    elif "therapy-related" in lowered or "therapy related" in lowered:
        conditions.append({
            "table": "sample",
            "column": "specific_dx_at_inclusion",
            "operator": "CONTAINS",
            "value": "Therapy-related",
            "value_type": "string",
        })
    elif "mixed phenotype" in lowered or "t/myeloid" in lowered:
        conditions.append({
            "table": "sample",
            "column": "specific_dx_at_inclusion",
            "operator": "CONTAINS",
            "value": "Mixed phenotype",
            "value_type": "string",
        })
    elif "refractory anaemia" in lowered or "refractory anemia" in lowered:
        conditions.append({
            "table": "sample",
            "column": "specific_dx_at_inclusion",
            "operator": "CONTAINS",
            "value": "Refractory anaemia",
            "value_type": "string",
        })
    
    # Parse general disease categories
    if "aml" in lowered or "acute myeloid" in lowered:
        conditions.append({
            "table": "sample",
            "column": "dx_at_inclusion",
            "operator": "CONTAINS",
            "value": "ACUTE MYELOID LEUKAEMIA",
            "value_type": "string",
        })
    elif "myelodysplastic" in lowered or "mds" in lowered:
        conditions.append({
            "table": "sample",
            "column": "dx_at_inclusion",
            "operator": "CONTAINS",
            "value": "MYELODYSPLASTIC",
            "value_type": "string",
        })
    elif "lymphoma" in lowered:
        conditions.append({
            "table": "sample",
            "column": "dx_at_inclusion",
            "operator": "CONTAINS",
            "value": "LYMPHOMA",
            "value_type": "string",
        })
    
    # Parse prior malignancy
    if "prior breast cancer" in lowered or "previous breast cancer" in lowered:
        conditions.append({
            "table": "patient",
            "column": "prior_malignancy",
            "operator": "CONTAINS",
            "value": "Breast Cancer",
            "value_type": "string",
        })
    elif "prior prostate" in lowered or "previous prostate" in lowered:
        conditions.append({
            "table": "patient",
            "column": "prior_malignancy",
            "operator": "CONTAINS",
            "value": "Prostate Cancer",
            "value_type": "string",
        })
    elif "prior lung cancer" in lowered or "previous lung cancer" in lowered:
        conditions.append({
            "table": "patient",
            "column": "prior_malignancy",
            "operator": "CONTAINS",
            "value": "Lung Cancer",
            "value_type": "string",
        })
    elif "prior melanoma" in lowered or "previous melanoma" in lowered:
        conditions.append({
            "table": "patient",
            "column": "prior_malignancy",
            "operator": "CONTAINS",
            "value": "Melanoma",
            "value_type": "string",
        })
    elif "prior skin cancer" in lowered or "previous skin cancer" in lowered:
        conditions.append({
            "table": "patient",
            "column": "prior_malignancy",
            "operator": "CONTAINS",
            "value": "Skin cancer",
            "value_type": "string",
        })
    
    # Parse ELN2017 risk criteria
    if "favorable" in lowered and "risk" in lowered:
        conditions.append({
            "table": "sample",
            "column": "eln2017_criteria",
            "operator": "CONTAINS",
            "value": "Favorable",
            "value_type": "string",
        })
    elif "intermediate" in lowered and "risk" in lowered:
        conditions.append({
            "table": "sample",
            "column": "eln2017_criteria",
            "operator": "CONTAINS",
            "value": "Intermediate",
            "value_type": "string",
        })
    elif "adverse" in lowered and "risk" in lowered:
        conditions.append({
            "table": "sample",
            "column": "eln2017_criteria",
            "operator": "CONTAINS",
            "value": "Adverse",
            "value_type": "string",
        })
    
    # Parse specimen type filters (sample table)
    if "bone marrow aspirate" in lowered or "bma" in lowered:
        conditions.append({
            "table": "sample",
            "column": "specimen_type",
            "operator": "=",
            "value": "Bone Marrow Aspirate",
            "value_type": "string",
        })
    elif "peripheral blood" in lowered or ("blood" in lowered and "marrow" not in lowered):
        conditions.append({
            "table": "sample",
            "column": "specimen_type",
            "operator": "=",
            "value": "Peripheral Blood",
            "value_type": "string",
        })
    elif "leukapheresis" in lowered:
        conditions.append({
            "table": "sample",
            "column": "specimen_type",
            "operator": "=",
            "value": "Leukapheresis",
            "value_type": "string",
        })
    
    # Parse disease stage filters (sample table) - skip if ambiguous term was already flagged
    if "initial diagnosis" in lowered or "initial diagonoisis" in lowered:
        conditions.append({
            "table": "sample",
            "column": "disease_stage_at_specimen_collection",
            "operator": "=",
            "value": "Initial Diagnosis",
            "value_type": "string",
        })
    elif ("relapse" in lowered or "replapse" in lowered) and "remission" not in lowered:
        conditions.append({
            "table": "sample",
            "column": "disease_stage_at_specimen_collection",
            "operator": "=",
            "value": "Relapse",
            "value_type": "string",
        })
    elif "remission" in lowered and "disease_stage_at_specimen_collection" not in clarified_columns:
        # "Remission" exists in DB - add it directly (not ambiguous anymore)
        conditions.append({
            "table": "sample",
            "column": "disease_stage_at_specimen_collection",
            "operator": "=",
            "value": "Remission",
            "value_type": "string",
        })
    elif "residual" in lowered and "disease_stage_at_specimen_collection" not in clarified_columns:
        conditions.append({
            "table": "sample",
            "column": "disease_stage_at_specimen_collection",
            "operator": "=",
            "value": "Residual",
            "value_type": "string",
        })
    elif "unknown" in lowered and "stage" in lowered:
        conditions.append({
            "table": "sample",
            "column": "disease_stage_at_specimen_collection",
            "operator": "=",
            "value": "Unknown",
            "value_type": "string",
        })
    
    # Parse treatment/specimen groups
    if "post-transplant" in lowered or "post transplant" in lowered:
        conditions.append({
            "table": "sample",
            "column": "specimen_groups",
            "operator": "CONTAINS",
            "value": "Post-Transplant",
            "value_type": "string",
        })
    if "post-chemotherapy" in lowered or "post chemotherapy" in lowered or "post-chemo" in lowered:
        conditions.append({
            "table": "sample",
            "column": "specimen_groups",
            "operator": "CONTAINS",
            "value": "Post-Chemotherapy",
            "value_type": "string",
        })
    if "post-dli" in lowered or "post dli" in lowered:
        conditions.append({
            "table": "sample",
            "column": "specimen_groups",
            "operator": "CONTAINS",
            "value": "Post-DLI",
            "value_type": "string",
        })
    if "residual disease" in lowered and "specimen" in lowered:
        conditions.append({
            "table": "sample",
            "column": "specimen_groups",
            "operator": "CONTAINS",
            "value": "Residual Disease",
            "value_type": "string",
        })
    if "initial acute leukemia diagnosis" in lowered or "initial leukemia" in lowered:
        conditions.append({
            "table": "sample",
            "column": "specimen_groups",
            "operator": "CONTAINS",
            "value": "Initial Acute Leukemia Diagnosis",
            "value_type": "string",
        })
    
    # Parse sequencing availability
    if "rnaseq" in lowered or "rna-seq" in lowered or "rna seq" in lowered:
        if "available" in lowered or "availability" in lowered:
            conditions.append({
                "table": "sample",
                "column": "rnaseq_availability",
                "operator": "=",
                "value": "y",
                "value_type": "string",
            })
    if "exome" in lowered or "exomeseq" in lowered or "exome-seq" in lowered:
        if "available" in lowered or "availability" in lowered:
            conditions.append({
                "table": "sample",
                "column": "exomeseq_available",
                "operator": "=",
                "value": "y",
                "value_type": "string",
            })
    
    # Parse timepoint
    timepoint_match = re.search(r'timepoint\s*=?\s*(\d+)', lowered)
    if timepoint_match:
        conditions.append({
            "table": "sample",
            "column": "timepoint",
            "operator": "=",
            "value": int(timepoint_match.group(1)),
            "value_type": "number",
        })

    return {
        "conditions": conditions,
        "logical_operator": logical_operator,
        "requires_clarification": requires_clarification,
        "clarification_questions": questions,
        "clarification_fields": fields,
        "notes": None,
    }


def get_filters_from_llm(user_query: str, schema_metadata: Dict[str, List[Dict[str, str]]], conversation_state: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
    conversation_state = conversation_state or {}
    tool_schema = _build_tool_schema()
    system_prompt, user_prompt = _build_prompts(user_query, schema_metadata, conversation_state)

    if MOCK_LLM or not GEMINI_API_KEY:
        return _mock_filters(user_query, schema_metadata, conversation_state)

    try:
        result = _call_gemini(system_prompt, user_prompt, tool_schema)
        # Ensure result is a dict, not a list or other type
        if not isinstance(result, dict):
            return _mock_filters(user_query, schema_metadata, conversation_state)
        return result
    except Exception:
        # Fall back to mock to avoid hard 500s if Gemini schema parsing fails.
        return _mock_filters(user_query, schema_metadata, conversation_state)
