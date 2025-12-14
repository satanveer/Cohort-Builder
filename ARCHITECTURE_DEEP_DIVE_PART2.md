# 🏗️ Complete Architecture Deep Dive - Part 2
## Query Builder, Frontend & Complete Flow

---

## 7. 🔨 Query Builder & SQL Generation

**Think of this as:** A chef who takes your order (filters) and cooks it into a meal (SQL query) 👨‍🍳

### 📁 File: `backend/query_builder.py`

This converts filter conditions into safe SQL queries.

### Allowed Operators by Type:

```
┌─────────────────────────────────────────────────────────┐
│  NUMBER type (age, patient_id, etc.)                    │
│  Can use: >, >=, <, <=, =, BETWEEN, IN                  │
│                                                         │
│  Examples:                                              │
│  age > 65          ✅                                   │
│  age BETWEEN 40 AND 60  ✅                              │
│  patient_id IN (123, 124, 125)  ✅                      │
└─────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────┐
│  STRING type (gender, race, diagnosis)                  │
│  Can use: =, !=, CONTAINS, STARTS_WITH, ENDS_WITH, IN   │
│                                                         │
│  Examples:                                              │
│  gender = 'Female'  ✅                                  │
│  diagnosis CONTAINS 'AML'  ✅                           │
│  race IN ('White', 'Asian')  ✅                         │
│  gender > 50  ❌ NOT allowed!                           │
└─────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────┐
│  BOOLEAN type (true/false flags)                        │
│  Can use: =                                             │
│                                                         │
│  Examples:                                              │
│  is_active = true  ✅                                   │
└─────────────────────────────────────────────────────────┘
```

### Table Aliases:

```python
TABLE_ALIASES = {
    "patient": "p",    # patient table → p
    "sample": "s"      # sample table → s
}
```

**Why use aliases?**

```sql
-- Without aliases (long and messy):
SELECT patient.patient_id, sample.eln2017_criteria 
FROM patient 
JOIN sample ON patient.patient_id = sample.patient_id

-- With aliases (clean and short):
SELECT p.patient_id, s.eln2017_criteria 
FROM patient p 
JOIN sample s ON p.patient_id = s.patient_id
```

---

### Main Function: `build_join_sql()`

**Input:**

```python
filters_payload = {
  "conditions": [
    {
      "table": "patient",
      "column": "age_at_diagnosis",
      "operator": ">=",
      "value": 65,
      "value_type": "number"
    },
    {
      "table": "sample",
      "column": "eln2017_criteria",
      "operator": "CONTAINS",
      "value": "Adverse",
      "value_type": "string"
    }
  ],
  "logical_operator": "AND"
}
page = 1
page_size = 20
```

**Process:**

### STEP 1: Extract Conditions

```python
conditions = filters_payload.get("conditions", [])
logical_operator = filters_payload.get("logical_operator", "AND")

snippets = []  # Will hold SQL fragments
params = []    # Will hold parameter values
```

### STEP 2: Build SQL Snippet for Each Condition

Let's process the first condition: `age >= 65`

```python
cond = {
    "table": "patient",
    "column": "age_at_diagnosis",
    "operator": ">=",
    "value": 65
}

# 1. Validate column exists
col_type = get_column_type(schema, "patient", "age_at_diagnosis")
# Returns: "number"

# 2. Validate operator is allowed for this type
validate_operator("number", ">=")
# "number" can use ">=" ✅

# 3. Build SQL snippet
snippet, snippet_params = build_snippet("patient", "age_at_diagnosis", ">=", 65)
```

**Inside `build_snippet()`:**

```python
def build_snippet(table, column, operator, value):
    alias = TABLE_ALIASES[table]  # "patient" → "p"
    col_expr = f'{alias}."{column}"'  # p."age_at_diagnosis"
    
    if operator == ">=":
        params.append(value)  # Add 65 to params list
        return (f"{col_expr} >= ?", params)
        # Returns: ("p.\"age_at_diagnosis\" >= ?", [65])
```

**Visual transformation:**

```
Input:
┌──────────────────────────────────────┐
│ table: "patient"                     │
│ column: "age_at_diagnosis"           │
│ operator: ">="                       │
│ value: 65                            │
└──────────────────────────────────────┘
         ↓
Get alias: "patient" → "p"
         ↓
Build column reference: p."age_at_diagnosis"
         ↓
Combine with operator: p."age_at_diagnosis" >= ?
         ↓
Store value for ?: [65]
         ↓
Output:
┌──────────────────────────────────────┐
│ SQL: p."age_at_diagnosis" >= ?       │
│ Params: [65]                         │
└──────────────────────────────────────┘
```

Now process the second condition: `eln2017_criteria CONTAINS Adverse`

```python
cond = {
    "table": "sample",
    "column": "eln2017_criteria",
    "operator": "CONTAINS",
    "value": "Adverse"
}

snippet, snippet_params = build_snippet("sample", "eln2017_criteria", "CONTAINS", "Adverse")
```

**`build_snippet()` for CONTAINS:**

```python
def build_snippet(table, column, operator, value):
    if operator == "CONTAINS":
        params.append(f"%{value}%")  # Add %Adverse% to params
        return (f'{alias}."{column}" LIKE ?', params)
        # Returns: ("s.\"eln2017_criteria\" LIKE ?", ["%Adverse%"])
```

**Why `%Adverse%`?**

```
LIKE operator in SQL:
  LIKE 'Adverse'       → Exact match only
  LIKE 'Adverse%'      → Starts with "Adverse"
  LIKE '%Adverse'      → Ends with "Adverse"
  LIKE '%Adverse%'     → Contains "Adverse" anywhere ✅

Examples that match '%Adverse%':
  ✅ "Adverse"
  ✅ "IntermediateOrAdverse"
  ✅ "Adverse-Risk"
  ❌ "Favorable"
```

**After processing both conditions:**

```python
snippets = [
    "p.\"age_at_diagnosis\" >= ?",
    "s.\"eln2017_criteria\" LIKE ?"
]

params = [65, "%Adverse%"]
```

### STEP 3: Build WHERE Clause

```python
if snippets:
    joiner = f" {logical_operator} "  # " AND "
    where_clause = "WHERE " + joiner.join(snippets)

# Result:
# "WHERE p.\"age_at_diagnosis\" >= ? AND s.\"eln2017_criteria\" LIKE ?"
```

**Visual:**

```
snippets[0]: p."age_at_diagnosis" >= ?
                    │
                   AND
                    │
snippets[1]: s."eln2017_criteria" LIKE ?
                    ↓
Combined:
WHERE p."age_at_diagnosis" >= ? AND s."eln2017_criteria" LIKE ?
```

### STEP 4: Build Main SELECT Query

```python
base_select = (
    "SELECT p.*, s.*, 1.0 as match_confidence "
    "FROM patient p JOIN sample s ON p.patient_id = s.patient_id "
)

sql = base_select + where_clause + " ORDER BY match_confidence DESC LIMIT ? OFFSET ?"
```

**Breaking it down:**

```
SELECT p.*, s.*, 1.0 as match_confidence
  ↑
Get all columns from both tables + a confidence score

FROM patient p 
  ↑
Use patient table with alias "p"

JOIN sample s ON p.patient_id = s.patient_id
  ↑
Combine with sample table where patient IDs match

WHERE p."age_at_diagnosis" >= ? AND s."eln2017_criteria" LIKE ?
  ↑
Filter conditions

ORDER BY match_confidence DESC
  ↑
Sort by confidence (currently always 1.0)

LIMIT ? OFFSET ?
  ↑
Pagination: get 20 rows starting from position 0
```

### STEP 5: Add Pagination Parameters

```python
offset = max(page - 1, 0) * page_size
# page=1, page_size=20 → offset = 0
# page=2, page_size=20 → offset = 20
# page=3, page_size=20 → offset = 40

params_with_pagination = params + [page_size, offset]
# [65, "%Adverse%", 20, 0]
```

**Pagination visual:**

```
page_size = 20

Page 1: LIMIT 20 OFFSET 0   → Rows 1-20
Page 2: LIMIT 20 OFFSET 20  → Rows 21-40
Page 3: LIMIT 20 OFFSET 40  → Rows 41-60
```

### STEP 6: Build COUNT Query

```python
count_sql = (
    "SELECT COUNT(DISTINCT p.patient_id) "
    "FROM patient p JOIN sample s ON p.patient_id = s.patient_id "
)
if where_clause:
    count_sql += where_clause

count_params = params.copy()  # [65, "%Adverse%"]
```

**Why COUNT query?**

```
We need to know: How many TOTAL patients match?

COUNT query returns: 87
Main query returns:  20 patients (page 1)

This tells us:
  Total: 87 patients
  Pages: 87 ÷ 20 = 5 pages
  Current page: 1 of 5
```

### STEP 7: Return Both Queries

```python
return {
    "sql": "SELECT p.*, s.*, 1.0 as match_confidence FROM patient p JOIN sample s ON p.patient_id = s.patient_id WHERE p.\"age_at_diagnosis\" >= ? AND s.\"eln2017_criteria\" LIKE ? ORDER BY match_confidence DESC LIMIT ? OFFSET ?",
    "params": [65, "%Adverse%", 20, 0],
    "count_sql": "SELECT COUNT(DISTINCT p.patient_id) FROM patient p JOIN sample s ON p.patient_id = s.patient_id WHERE p.\"age_at_diagnosis\" >= ? AND s.\"eln2017_criteria\" LIKE ?",
    "count_params": [65, "%Adverse%"]
}
```

---

### Special Operators Explained:

#### 1. BETWEEN

```python
# Input:
{operator: "BETWEEN", value: [40, 60]}

# Output:
SQL: p."age_at_diagnosis" BETWEEN ? AND ?
Params: [40, 60]

# Executed as:
WHERE age_at_diagnosis BETWEEN 40 AND 60
```

#### 2. IN

```python
# Input:
{operator: "IN", value: ["Male", "Female"]}

# Output:
SQL: p."gender" IN (?, ?)
Params: ["Male", "Female"]

# Executed as:
WHERE gender IN ('Male', 'Female')
```

#### 3. STARTS_WITH

```python
# Input:
{operator: "STARTS_WITH", value: "Wave"}

# Output:
SQL: p."cohort" LIKE ?
Params: ["Wave%"]

# Matches:
✅ "Waves1-2"
✅ "Waves3-4"
❌ "OtherCohort"
```

#### 4. ENDS_WITH

```python
# Input:
{operator: "ENDS_WITH", value: "Leukemia"}

# Output:
SQL: s."diagnosis" LIKE ?
Params: ["%Leukemia"]

# Matches:
✅ "Acute Myeloid Leukemia"
✅ "Lymphocytic Leukemia"
❌ "Leukemia-AML"
```

---

### Complete Example Flow:

```
Input Filters
┌──────────────────────────────────────┐
│ age >= 65                            │
│ eln2017_criteria CONTAINS "Adverse"  │
└──────────────────────────────────────┘
              ↓
         Validate
┌──────────────────────────────────────┐
│ ✅ age column exists (number type)   │
│ ✅ >= allowed for numbers            │
│ ✅ eln2017 column exists (string)    │
│ ✅ CONTAINS allowed for strings      │
└──────────────────────────────────────┘
              ↓
    Build SQL Snippets
┌──────────────────────────────────────┐
│ p."age_at_diagnosis" >= ?            │
│ s."eln2017_criteria" LIKE ?          │
└──────────────────────────────────────┘
              ↓
      Join with AND
┌──────────────────────────────────────┐
│ WHERE p."age" >= ?                   │
│   AND s."eln2017" LIKE ?             │
└──────────────────────────────────────┘
              ↓
   Add SELECT, FROM, JOIN
┌──────────────────────────────────────┐
│ SELECT p.*, s.*                      │
│ FROM patient p                       │
│ JOIN sample s ON p.id = s.patient_id │
│ WHERE p."age" >= ?                   │
│   AND s."eln2017" LIKE ?             │
│ LIMIT 20 OFFSET 0                    │
└──────────────────────────────────────┘
              ↓
    Add Parameters
┌──────────────────────────────────────┐
│ Params: [65, "%Adverse%", 20, 0]     │
└──────────────────────────────────────┘
              ↓
      Execute in Database
┌──────────────────────────────────────┐
│ ? replaced with 65                   │
│ ? replaced with "%Adverse%"          │
│ ? replaced with 20                   │
│ ? replaced with 0                    │
└──────────────────────────────────────┘
              ↓
         Results!
```

---

## 8. 🎨 Frontend Architecture

**Think of this as:** The restaurant dining area where customers order and receive their food 🍽️

### File Structure:

```
frontend/
├── src/
│   ├── main.jsx                 ← App entry point
│   ├── App.jsx                  ← Root component
│   ├── pages/
│   │   └── CohortBuilderPage.jsx ← Main page
│   ├── components/
│   │   ├── SearchBar.jsx         ← Search input
│   │   ├── ClarificationDialog.jsx ← Popup dialog
│   │   ├── FilterChips.jsx       ← Show active filters
│   │   ├── CohortSummary.jsx     ← Stats summary
│   │   ├── PatientsTable.jsx     ← Results table
│   │   └── StatsCharts.jsx       ← Bar/pie charts
│   └── api/
│       └── cohortApi.js          ← Backend communication
```

### Component Hierarchy:

```
App
 │
 └── CohortBuilderPage
      │
      ├── SearchBar
      │
      ├── ClarificationDialog (conditional)
      │
      ├── Error Display (conditional)
      │
      └── Results (conditional)
           │
           ├── FilterChips
           ├── CohortSummary
           ├── PatientsTable
           └── StatsCharts
```

---

### Entry Point: `main.jsx`

```jsx
import ReactDOM from "react-dom/client";
import App from "./App.jsx";

ReactDOM.createRoot(document.getElementById("root")).render(
  <App />
);
```

**What this does:**

```
1. Find <div id="root"> in index.html
2. Create a React "root" there
3. Render <App /> inside it
```

### Root Component: `App.jsx`

```jsx
export default function App() {
  return (
    <div className="min-h-screen bg-slate-50">
      <CohortBuilderPage />
    </div>
  );
}
```

Simple wrapper that applies background color.

---

### Main Page: `CohortBuilderPage.jsx`

**State Variables:**

```jsx
const [query, setQuery] = useState("");
// What user typed in search bar
// Example: "elderly patients with high risk"

const [loading, setLoading] = useState(false);
// Is API call in progress?
// true → show spinner, false → hide spinner

const [error, setError] = useState("");
// Error message to display
// Example: "❌ Cannot search by: WBC count..."

const [result, setResult] = useState(null);
// API response with patient data
// Example: {total_patients: 87, patients: [...], ...}

const [clarificationPrompt, setClarificationPrompt] = useState(null);
// Data for clarification dialog
// Example: {questions: [...], fields: [...]}

const [clarifications, setClarifications] = useState([]);
// User's answers to clarification questions
// Example: [{column: "age", value: "65"}, ...]

const [page, setPage] = useState(1);
// Current page number for pagination

const [debugInfo, setDebugInfo] = useState(null);
// Debug data from backend (for developers)
```

**State Visual:**

```
┌─────────────────────────────────────────────┐
│  Component State                            │
├─────────────────────────────────────────────┤
│  query: "elderly patients with high risk"   │
│  loading: false                             │
│  error: ""                                  │
│  result: null                               │
│  clarificationPrompt: {                     │
│    questions: ["What age?"],                │
│    fields: [...]                            │
│  }                                          │
│  clarifications: []                         │
│  page: 1                                    │
└─────────────────────────────────────────────┘
          ↓
     Determines what to render
          ↓
┌─────────────────────────────────────────────┐
│  Rendered UI                                │
├─────────────────────────────────────────────┤
│  ✅ SearchBar (always shown)                │
│  ✅ ClarificationDialog (shown because      │
│     clarificationPrompt is not null)        │
│  ❌ Error (hidden - error is empty)         │
│  ❌ Results (hidden - result is null)       │
└─────────────────────────────────────────────┘
```

---

### Main Submit Handler:

```jsx
async function handleSubmitQuery(opts = {}) {
  // Build payload for API
  const payload = {
    query,                    // From state
    page: opts.page || 1,
    pageSize: 20,
    clarifications: opts.clarifications !== undefined 
      ? opts.clarifications 
      : clarifications
  };
  
  setLoading(true);   // Show spinner
  setError("");       // Clear previous errors
  
  try {
    // Call backend API
    const data = await fetchCohort(payload);
    
    // Check response type
    if (data.has_warnings) {
      // Unsupported terms
      setError(data.warnings.join(" "));
      setResult(null);
    } else if (data.requires_clarification) {
      // Need user input
      setClarificationPrompt({
        questions: data.clarification_questions,
        fields: data.clarification_fields
      });
      setResult(null);
    } else {
      // Success! Show results
      setResult(data);
      setClarificationPrompt(null);
      setPage(payload.page);
    }
  } catch (err) {
    setError(err.message);
  } finally {
    setLoading(false);  // Hide spinner
  }
}
```

**Flow diagram:**

```
User clicks "Run"
      ↓
handleSubmitQuery()
      ↓
setLoading(true) ← Show spinner
      ↓
Call API
      ↓
Wait for response...
      ↓
┌─────┴─────┬──────────┐
│           │          │
▼           ▼          ▼
Warnings  Clarification  Success
│           │          │
│           │          │
setError   setClarif  setResult
│          Prompt     │
│           │          │
▼           ▼          ▼
Show      Show       Show
amber     dialog     table
warning              +charts
│           │          │
└───────────┴──────────┘
      ↓
setLoading(false) ← Hide spinner
```

---

### Clarification Dialog: `ClarificationDialog.jsx`

**Props received:**

```jsx
{
  questions: [
    "You said 'elderly'. What minimum age?",
    "You said 'high risk'. Which risk category?"
  ],
  fields: [
    {
      column: "age_at_diagnosis",
      question: "What minimum age?",
      suggested_options: [60, 65, 70]
    },
    {
      column: "eln2017_criteria",
      question: "Which risk category?",
      suggested_options: ["Adverse", "IntermediateOrAdverse"]
    }
  ],
  onSubmit: function(answers) { ... },
  onCancel: function() { ... }
}
```

**Component structure:**

```jsx
function ClarificationDialog({ questions, fields, onSubmit, onCancel }) {
  const [selectedOptions, setSelectedOptions] = useState({});
  // {
  //   "age_at_diagnosis": "65",
  //   "eln2017_criteria": "Adverse"
  // }
  
  function handleOptionClick(column, value) {
    setSelectedOptions(prev => ({
      ...prev,
      [column]: value
    }));
  }
  
  function handleSubmit() {
    const answers = fields.map(field => ({
      column: field.column,
      value: selectedOptions[field.column]
    }));
    
    onSubmit(answers);
  }
  
  return (
    <div className="modal-overlay">
      <div className="modal">
        <h2>We need some clarification</h2>
        
        {fields.map(field => (
          <div key={field.column}>
            <p>{field.question}</p>
            
            {field.suggested_options.map(option => (
              <button
                onClick={() => handleOptionClick(field.column, option)}
                className={
                  selectedOptions[field.column] === option
                    ? "selected"  // Green background
                    : "default"   // White background
                }
              >
                {option}
                {selectedOptions[field.column] === option && " ✓"}
              </button>
            ))}
          </div>
        ))}
        
        <button onClick={onCancel}>Cancel</button>
        <button onClick={handleSubmit}>Submit</button>
      </div>
    </div>
  );
}
```

**User interaction:**

```
Initial state:
selectedOptions = {}

User clicks [65]:
         ↓
handleOptionClick("age_at_diagnosis", "65")
         ↓
selectedOptions = {
  "age_at_diagnosis": "65"
}
         ↓
Button [65] turns GREEN ✓

User clicks [Adverse]:
         ↓
handleOptionClick("eln2017_criteria", "Adverse")
         ↓
selectedOptions = {
  "age_at_diagnosis": "65",
  "eln2017_criteria": "Adverse"
}
         ↓
Button [Adverse] turns GREEN ✓

User clicks "Submit":
         ↓
handleSubmit()
         ↓
Convert to array:
[
  {column: "age_at_diagnosis", value: "65"},
  {column: "eln2017_criteria", value: "Adverse"}
]
         ↓
Call onSubmit(answers)
         ↓
Parent receives answers
         ↓
Re-submit query with clarifications
```

---

### API Communication: `cohortApi.js`

```javascript
import axios from "axios";

const API_BASE = "http://localhost:5003/api";

export async function fetchCohort(payload) {
  const { data } = await axios.post("/cohort", payload);
  return data;
}
```

**What it does:**

```
1. Create axios client pointing to backend
2. Send POST request to /api/cohort
3. Wait for response
4. Return the data

fetchCohort({query: "elderly patients", ...})
         ↓
POST http://localhost:5003/api/cohort
         ↓
{
  query: "elderly patients",
  page: 1,
  pageSize: 20,
  clarifications: []
}
         ↓
Backend processes...
         ↓
Response: {requires_clarification: true, ...}
         ↓
Return to caller
```

---

## 9. 🔄 Complete Request Flow

Let's trace a complete user journey from start to finish!

### Scenario: "elderly patients with high risk"

```
═══════════════════════════════════════════════════════════
ROUND 1: Initial Query (No clarifications)
═══════════════════════════════════════════════════════════

👤 USER
  │ Types in search box: "elderly patients with high risk"
  │ Clicks "Run" button
  ▼

🎨 FRONTEND - CohortBuilderPage
  │ handleSubmitQuery() called
  │ payload = {
  │   query: "elderly patients with high risk",
  │   page: 1,
  │   pageSize: 20,
  │   clarifications: []
  │ }
  │ setLoading(true) → Show spinner
  │ Call fetchCohort(payload)
  ▼

🌐 HTTP REQUEST
  │ POST http://localhost:5003/api/cohort
  │ Body: JSON payload
  ▼

🔧 BACKEND - app.py
  │ @app.route("/api/cohort")
  │ def cohort():
  │ 
  │ STEP 1: Parse request
  │   user_query = "elderly patients with high risk"
  │   clarifications = []
  │ 
  │ STEP 2: Load schema_metadata.json
  │ 
  │ STEP 3: Call get_filters_from_llm()
  ▼

🧠 BACKEND - llm.py
  │ get_filters_from_llm(query, schema, conversation_state)
  │ 
  │ PHASE 1: Process clarifications
  │   clarifications = [] → Nothing to process
  │ 
  │ PHASE 2: Check unsupported terms
  │   "elderly" in MEDICAL_TERMS? ❌ No
  │   "high risk" in MEDICAL_TERMS? ❌ No
  │   → Continue
  │ 
  │ PHASE 3: Check ambiguous terms
  │   lowered = "elderly patients with high risk"
  │   
  │   Check "elderly":
  │     Found! ✅
  │     questions.append("What minimum age for 'elderly'?")
  │     fields.append({
  │       column: "age_at_diagnosis",
  │       options: [60, 65, 70]
  │     })
  │   
  │   Check "high risk":
  │     Found! ✅
  │     questions.append("Which risk category?")
  │     fields.append({
  │       column: "eln2017_criteria",
  │       options: ["Adverse", "IntermediateOrAdverse"]
  │     })
  │   
  │   requires_clarification = True
  │ 
  │ RETURN: {
  │   requires_clarification: true,
  │   clarification_questions: [
  │     "You said 'elderly'. What minimum age?",
  │     "You said 'high risk'. Which risk category?"
  │   ],
  │   clarification_fields: [
  │     {column: "age_at_diagnosis", options: [60,65,70]},
  │     {column: "eln2017_criteria", options: ["Adverse","..."]}
  │   ]
  │ }
  ▼

🔧 BACKEND - app.py
  │ Receives filters from LLM
  │ 
  │ Check: filters.get("requires_clarification")
  │   → True!
  │ 
  │ Return JSON response:
  │ {
  │   requires_clarification: true,
  │   clarification_questions: [...],
  │   clarification_fields: [...]
  │ }
  ▼

🌐 HTTP RESPONSE
  │ Status: 200 OK
  │ Body: JSON with clarification data
  ▼

🎨 FRONTEND - CohortBuilderPage
  │ Receives response in handleSubmitQuery()
  │ 
  │ Check: data.requires_clarification
  │   → true
  │ 
  │ setClarificationPrompt({
  │   questions: [...],
  │   fields: [...]
  │ })
  │ setResult(null)
  │ setLoading(false) → Hide spinner
  ▼

🎨 FRONTEND - Re-render
  │ {clarificationPrompt && <ClarificationDialog />}
  │   → clarificationPrompt is not null
  │   → Dialog appears!
  ▼

👤 USER
  │ Sees modal dialog
  │ Question 1: "What minimum age for 'elderly'?"
  │   Options: [60] [65] [70]
  │   Clicks [65] → Button turns green ✓
  │ 
  │ Question 2: "Which risk category for 'high risk'?"
  │   Options: [Adverse] [IntermediateOrAdverse]
  │   Clicks [Adverse] → Button turns green ✓
  │ 
  │ Clicks "Submit Answers"
  ▼

🎨 FRONTEND - ClarificationDialog
  │ handleSubmit() called
  │ 
  │ Build answers array:
  │ [
  │   {column: "age_at_diagnosis", value: "65"},
  │   {column: "eln2017_criteria", value: "Adverse"}
  │ ]
  │ 
  │ Call onSubmit(answers)
  ▼

🎨 FRONTEND - CohortBuilderPage
  │ handleClarificationSubmit(answers) called
  │ 
  │ setClarifications(answers)
  │ setClarificationPrompt(null) → Close dialog
  │ handleSubmitQuery({clarifications: answers})
  │   → Re-submit the query!

═══════════════════════════════════════════════════════════
ROUND 2: Query with Clarifications
═══════════════════════════════════════════════════════════

🎨 FRONTEND
  │ payload = {
  │   query: "elderly patients with high risk",
  │   page: 1,
  │   pageSize: 20,
  │   clarifications: [
  │     {column: "age_at_diagnosis", value: "65"},
  │     {column: "eln2017_criteria", value: "Adverse"}
  │   ]
  │ }
  │ setLoading(true)
  │ Call fetchCohort(payload)
  ▼

🌐 HTTP REQUEST
  │ POST http://localhost:5003/api/cohort
  ▼

🔧 BACKEND - app.py
  │ Parse request
  │   clarifications = [...]  ← Now we have clarifications!
  │ 
  │ Call get_filters_from_llm()
  ▼

🧠 BACKEND - llm.py
  │ PHASE 1: Process clarifications
  │   
  │   Clarification 1:
  │     column: "age_at_diagnosis"
  │     value: "65"
  │     → Add condition: {
  │         table: "patient",
  │         column: "age_at_diagnosis",
  │         operator: ">=",
  │         value: 65
  │       }
  │     → Mark "age_at_diagnosis" as clarified
  │   
  │   Clarification 2:
  │     column: "eln2017_criteria"
  │     value: "Adverse"
  │     → Add condition: {
  │         table: "sample",
  │         column: "eln2017_criteria",
  │         operator: "=",
  │         value: "Adverse"
  │       }
  │     → Mark "eln2017_criteria" as clarified
  │ 
  │ PHASE 2: Check unsupported terms
  │   → None found
  │ 
  │ PHASE 3: Check ambiguous terms
  │   "elderly" found BUT already clarified → Skip
  │   "high risk" found BUT already clarified → Skip
  │   requires_clarification = False
  │ 
  │ PHASE 4: Parse explicit filters
  │   No other filters to add
  │ 
  │ RETURN: {
  │   requires_clarification: false,
  │   conditions: [
  │     {table: "patient", column: "age_at_diagnosis", op: ">=", value: 65},
  │     {table: "sample", column: "eln2017_criteria", op: "=", value: "Adverse"}
  │   ],
  │   logical_operator: "AND"
  │ }
  ▼

🔧 BACKEND - app.py
  │ filters = {...}
  │ 
  │ Check warnings → None
  │ Check clarification → False
  │ 
  │ Call build_join_sql(filters, 1, 20, schema)
  ▼

🔨 BACKEND - query_builder.py
  │ Process condition 1: age >= 65
  │   validate → ✅
  │   snippet → "p.\"age_at_diagnosis\" >= ?"
  │   params → [65]
  │ 
  │ Process condition 2: eln2017 = Adverse
  │   validate → ✅
  │   snippet → "s.\"eln2017_criteria\" = ?"
  │   params → [65, "Adverse"]
  │ 
  │ Build WHERE clause:
  │   "WHERE p.\"age_at_diagnosis\" >= ? AND s.\"eln2017_criteria\" = ?"
  │ 
  │ Build main query:
  │   SELECT p.*, s.*, 1.0 as match_confidence
  │   FROM patient p
  │   JOIN sample s ON p.patient_id = s.patient_id
  │   WHERE p."age_at_diagnosis" >= ? AND s."eln2017_criteria" = ?
  │   LIMIT 20 OFFSET 0
  │ 
  │ Add pagination params: [65, "Adverse", 20, 0]
  │ 
  │ Build count query:
  │   SELECT COUNT(DISTINCT p.patient_id)
  │   FROM patient p
  │   JOIN sample s ON p.patient_id = s.patient_id
  │   WHERE p."age_at_diagnosis" >= ? AND s."eln2017_criteria" = ?
  │ 
  │ Count params: [65, "Adverse"]
  │ 
  │ RETURN: {
  │   sql: "SELECT...",
  │   params: [65, "Adverse", 20, 0],
  │   count_sql: "SELECT COUNT...",
  │   count_params: [65, "Adverse"]
  │ }
  ▼

🔧 BACKEND - app.py
  │ sql_parts = {...}
  │ 
  │ Execute COUNT query:
  │   total_patients = fetch_scalar(count_sql, count_params)
  ▼

💾 DATABASE - db.py
  │ Execute: "SELECT COUNT(DISTINCT p.patient_id) 
  │           FROM patient p JOIN sample s 
  │           ON p.patient_id = s.patient_id 
  │           WHERE p.\"age_at_diagnosis\" >= 65 
  │           AND s.\"eln2017_criteria\" = 'Adverse'"
  │ 
  │ Database scans tables...
  │ Finds 87 matching patients
  │ 
  │ Returns: 87
  ▼

🔧 BACKEND - app.py
  │ total_patients = 87
  │ 
  │ Execute DATA query:
  │   rows = fetch_all(sql, params)
  ▼

💾 DATABASE - db.py
  │ Execute: "SELECT p.*, s.*, 1.0 as match_confidence
  │           FROM patient p JOIN sample s
  │           ON p.patient_id = s.patient_id
  │           WHERE p.\"age_at_diagnosis\" >= 65
  │           AND s.\"eln2017_criteria\" = 'Adverse'
  │           LIMIT 20 OFFSET 0"
  │ 
  │ Returns 20 patient records:
  │ [
  │   {patient_id: 2558, age: 75, gender: "Male", eln2017: "Adverse", ...},
  │   {patient_id: 2347, age: 68, gender: "Female", eln2017: "Adverse", ...},
  │   ... 18 more ...
  │ ]
  ▼

🔧 BACKEND - app.py
  │ rows = [20 patient records]
  │ 
  │ Build summary:
  │   summary = build_summary(rows, schema)
  ▼

🔧 BACKEND - app.py (build_summary)
  │ Extract ages: [75, 68, 71, 69, 72, ...]
  │   age_min = 65
  │   age_max = 89
  │   age_avg = 74.2
  │ 
  │ Count genders:
  │   Male: 12
  │   Female: 8
  │ 
  │ Return: {
  │   age_min: 65,
  │   age_max: 89,
  │   age_avg: 74.2,
  │   gender_counts: {Male: 12, Female: 8}
  │ }
  ▼

🔧 BACKEND - app.py
  │ summary = {...}
  │ total_pages = ceil(87 / 20) = 5
  │ 
  │ Build response:
  │ {
  │   requires_clarification: false,
  │   filters: [
  │     {table: "patient", column: "age_at_diagnosis", ...},
  │     {table: "sample", column: "eln2017_criteria", ...}
  │   ],
  │   logical_operator: "AND",
  │   sql: "SELECT...",
  │   total_patients: 87,
  │   page: 1,
  │   pageSize: 20,
  │   total_pages: 5,
  │   summary: {age_min: 65, age_max: 89, ...},
  │   patients: [20 records],
  │   debug: {...}
  │ }
  │ 
  │ Return JSON
  ▼

🌐 HTTP RESPONSE
  │ Status: 200 OK
  │ Body: Full results JSON
  ▼

🎨 FRONTEND - CohortBuilderPage
  │ Receives response in handleSubmitQuery()
  │ 
  │ Check: data.requires_clarification → false
  │ Check: data.has_warnings → false
  │ 
  │ setResult(data)
  │ setClarificationPrompt(null)
  │ setPage(1)
  │ setLoading(false)
  ▼

🎨 FRONTEND - Re-render
  │ {result && <Results />}
  │   → result is not null
  │   → Results section appears!
  │ 
  │ Renders:
  │   <FilterChips />
  │     Shows: "age >= 65 AND eln2017 = Adverse"
  │   
  │   <CohortSummary />
  │     Shows: "87 Total patients"
  │             "Age: 65-89 (avg 74.2)"
  │             "Male: 12, Female: 8"
  │             "Page 1 of 5"
  │   
  │   <PatientsTable />
  │     Shows table with 20 rows:
  │     | patient_id | age | gender | eln2017 | ...
  │     |    2558    | 75  | Male   | Adverse | ...
  │     |    2347    | 68  | Female | Adverse | ...
  │     | ...
  │   
  │   <StatsCharts />
  │     Bar chart: Age distribution (most at 65-89)
  │     Pie chart: Gender split (12 Male, 8 Female)
  ▼

👤 USER
  │ Sees complete results!
  │ Can click "Next" to see page 2
  │ Can enter a new query to search again
  
✅ DONE!
```

---

## 10. 📊 State Management & Data Flow

### Frontend State Lifecycle

```
═══════════════════════════════════════════════════════════
INITIAL STATE (Page Load)
═══════════════════════════════════════════════════════════

query: ""
loading: false
error: ""
result: null
clarificationPrompt: null
clarifications: []
page: 1

UI Shows:
  ✅ Empty search bar
  ❌ No dialog
  ❌ No error
  ❌ No results

═══════════════════════════════════════════════════════════
USER TYPES QUERY
═══════════════════════════════════════════════════════════

query: "elderly patients with high risk"  ← Changed
loading: false
error: ""
result: null
clarificationPrompt: null
clarifications: []
page: 1

UI Shows:
  ✅ Search bar with text
  ❌ No dialog
  ❌ No error
  ❌ No results

═══════════════════════════════════════════════════════════
USER CLICKS "RUN"
═══════════════════════════════════════════════════════════

query: "elderly patients with high risk"
loading: true  ← Changed (spinner appears)
error: ""
result: null
clarificationPrompt: null
clarifications: []
page: 1

UI Shows:
  ✅ Search bar with spinner
  ❌ No dialog
  ❌ No error
  ❌ No results

═══════════════════════════════════════════════════════════
RESPONSE 1: NEEDS CLARIFICATION
═══════════════════════════════════════════════════════════

query: "elderly patients with high risk"
loading: false  ← Changed (spinner hides)
error: ""
result: null
clarificationPrompt: {  ← Changed (dialog data)
  questions: ["What age?", "Which risk?"],
  fields: [...]
}
clarifications: []
page: 1

UI Shows:
  ✅ Search bar
  ✅ Clarification Dialog (2 questions)
  ❌ No error
  ❌ No results

═══════════════════════════════════════════════════════════
USER SELECTS OPTIONS & SUBMITS
═══════════════════════════════════════════════════════════

query: "elderly patients with high risk"
loading: true  ← Changed (spinner again)
error: ""
result: null
clarificationPrompt: null  ← Changed (dialog closes)
clarifications: [  ← Changed (answers stored)
  {column: "age_at_diagnosis", value: "65"},
  {column: "eln2017_criteria", value: "Adverse"}
]
page: 1

UI Shows:
  ✅ Search bar with spinner
  ❌ No dialog (closed)
  ❌ No error
  ❌ No results

═══════════════════════════════════════════════════════════
RESPONSE 2: SUCCESS
═══════════════════════════════════════════════════════════

query: "elderly patients with high risk"
loading: false  ← Changed
error: ""
result: {  ← Changed (results data)
  total_patients: 87,
  patients: [...20 records...],
  summary: {...},
  filters: [...],
  ...
}
clarificationPrompt: null
clarifications: [...]
page: 1

UI Shows:
  ✅ Search bar
  ❌ No dialog
  ❌ No error
  ✅ Results section (table + charts)

═══════════════════════════════════════════════════════════
USER CLICKS "NEXT PAGE"
═══════════════════════════════════════════════════════════

query: "elderly patients with high risk"
loading: true  ← Changed
error: ""
result: {...}
clarificationPrompt: null
clarifications: [...]
page: 2  ← Changed

(API call for page 2...)

═══════════════════════════════════════════════════════════
RESPONSE 3: PAGE 2 RESULTS
═══════════════════════════════════════════════════════════

query: "elderly patients with high risk"
loading: false  ← Changed
error: ""
result: {  ← Changed (different 20 patients)
  total_patients: 87,
  patients: [...different 20...],
  page: 2,
  ...
}
clarificationPrompt: null
clarifications: [...]
page: 2

UI Shows:
  ✅ Search bar
  ❌ No dialog
  ❌ No error
  ✅ Results section (page 2 patients)
```

---

### Backend Request-Response Cycle

```
REQUEST ARRIVES
       ↓
┌─────────────────┐
│ Parse Payload   │
│ - query         │
│ - page          │
│ - clarifications│
└─────────────────┘
       ↓
┌─────────────────┐
│ Load Schema     │
│ metadata.json   │
└─────────────────┘
       ↓
┌─────────────────┐
│ Call LLM        │
│ Extract filters │
└─────────────────┘
       ↓
    Decision
       ↓
┌──────┴──────┬──────────┐
│             │          │
▼             ▼          ▼
Warnings   Clarification  Ready
│             │          │
▼             ▼          ▼
Return    Return      Build SQL
400       clarif           ↓
error     data          Execute
                           ↓
                       Get results
                           ↓
                       Calculate
                       summary
                           ↓
                       Return JSON
                       200 OK
```

---

## Summary

This comprehensive guide has walked you through:

1. **Database Setup**: CSV → SQLite with type inference
2. **Data Access**: Clean database query functions
3. **Schema Management**: Column validation and operator checking
4. **Backend API**: Flask routes and request handling
5. **LLM Processing**: Natural language → structured filters (4 phases)
6. **Query Builder**: Filters → safe parameterized SQL
7. **Frontend**: React components and state management
8. **Complete Flow**: Full trace of a real query
9. **State Changes**: How UI updates based on backend responses

**Key Concepts:**

✅ **Two-Phase Resolution**: Ask for clarification, then execute  
✅ **Schema-Driven Validation**: All operations checked against schema  
✅ **SQL Parameterization**: Safe from SQL injection  
✅ **Progressive Enhancement**: Works with or without AI  
✅ **Stateless Backend**: All context in request payload  
✅ **Rich Debug Info**: Full visibility into processing  

You now understand how every piece fits together! 🎉
