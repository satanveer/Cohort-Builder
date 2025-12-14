# 🏗️ Complete Architecture Deep Dive
## End-to-End Data Flow & Function Analysis
### A Beginner-Friendly Guide with Visual Diagrams

---

## 📚 Table of Contents

1. [🎯 Big Picture Overview](#1--big-picture-overview)
2. [💾 Foundation Layer: Database Setup](#2--foundation-layer-database-setup)
3. [🔌 Data Access Layer](#3--data-access-layer)
4. [📋 Schema Management](#4--schema-management)
5. [🌐 Backend API Layer](#5--backend-api-layer)
6. [🧠 LLM Processing Engine](#6--llm-processing-engine)
7. [🔨 Query Builder & SQL Generation](#7--query-builder--sql-generation)
8. [🎨 Frontend Architecture](#8--frontend-architecture)
9. [🔄 Complete Request Flow](#9--complete-request-flow)
10. [📊 State Management & Data Flow](#10--state-management--data-flow)

---

## 1. 🎯 Big Picture Overview

### What Does This Application Do?

Imagine you're a researcher who needs to find patients matching certain criteria. Instead of writing complex database queries, you just type in plain English:

> "Show me elderly patients with high risk leukemia"

The app understands your question, asks for clarification if needed, and shows you the results!

### System Layers (Like a Cake! 🎂)

```
┌─────────────────────────────────────────────────────────┐
│  LAYER 5: User Interface (React)                        │
│  What you see and click                                 │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐              │
│  │ Search   │  │ Dialog   │  │ Results  │              │
│  │ Bar      │  │ Popup    │  │ Table    │              │
│  └──────────┘  └──────────┘  └──────────┘              │
└─────────────────────────────────────────────────────────┘
                        ↕ HTTP Requests
┌─────────────────────────────────────────────────────────┐
│  LAYER 4: Backend API (Flask)                           │
│  Receives requests, coordinates everything              │
│  Route: POST /api/cohort                                │
└─────────────────────────────────────────────────────────┘
                        ↕
┌─────────────────────────────────────────────────────────┐
│  LAYER 3: LLM Brain (Gemini AI)                         │
│  Understands "elderly" → needs clarification            │
│  Understands "high risk" → needs clarification          │
└─────────────────────────────────────────────────────────┘
                        ↕
┌─────────────────────────────────────────────────────────┐
│  LAYER 2: Query Builder                                 │
│  Converts filters to SQL:                               │
│  "elderly" + user says "65" → age >= 65                 │
│  "high risk" + user says "Adverse" → risk = 'Adverse'   │
└─────────────────────────────────────────────────────────┘
                        ↕
┌─────────────────────────────────────────────────────────┐
│  LAYER 1: Database (SQLite)                             │
│  Stores patient data in tables                          │
│  Executes SQL queries and returns results               │
└─────────────────────────────────────────────────────────┘
```

### The Journey of a Query

```
👤 User
  │
  │ Types: "elderly patients with high risk"
  │
  ▼
🖥️ Frontend
  │
  │ Sends to backend
  │
  ▼
🧠 LLM Brain
  │
  │ Thinks: "What does 'elderly' mean? 60? 65? 70?"
  │ Thinks: "What does 'high risk' mean? Adverse? Intermediate?"
  │
  │ Asks user for clarification ❓
  │
  ▼
👤 User Answers
  │
  │ "elderly" = 65 years old
  │ "high risk" = Adverse category
  │
  ▼
🔨 Query Builder
  │
  │ Builds SQL: SELECT * FROM patients WHERE age >= 65 AND risk = 'Adverse'
  │
  ▼
💾 Database
  │
  │ Finds 87 matching patients
  │
  ▼
🖥️ Frontend
  │
  │ Shows results in a table with charts
  │
  ▼
👤 User sees results! 🎉
```

---

## 2. 💾 Foundation Layer: Database Setup

**Think of this as:** Building a library from books 📚

You have CSV files (like Excel spreadsheets) with patient data. We need to convert them into a database that can be queried quickly.

### 📁 File: `backend/setup_db.py`

This is the **FIRST** script that runs. It creates your database.

### Visual Flow:

```
CSV Files                  Setup Script              Database
┌─────────┐                                         ┌──────────┐
│patient  │                                         │ patient  │
│.csv     │ ──┐                                     │ table    │
└─────────┘   │                                     │          │
              │   ┌──────────────────────┐          │ 9 cols   │
┌─────────┐   │   │  setup_db.py         │          └──────────┘
│sample   │ ──┼──▶│                      │──────▶
│.csv     │   │   │ 1. Read CSVs         │          ┌──────────┐
└─────────┘   │   │ 2. Infer types       │          │ sample   │
              │   │ 3. Create tables     │          │ table    │
              │   │ 4. Insert data       │          │          │
              │   └──────────────────────┘          │ 19 cols  │
              │                                     └──────────┘
              │                                          │
              │                                          │
              └──────────────────────────────────────────┘
                                                    cohort.db
```

### Step-by-Step Process:

#### Step 1: Reading CSV File

**Input:** A CSV file that looks like this:

```
patient_id,age_at_diagnosis,gender,race
123,65,Male,White
124,42,Female,Asian
125,71,Male,Black
```

**What the code does:**

```python
def read_csv_headers_and_types(csv_path):
    # Open the CSV file
    with open(csv_path) as f:
        reader = csv.DictReader(f)
        
        # Get column names
        headers = ["patient_id", "age_at_diagnosis", "gender", "race"]
        
        # Read all rows
        rows = [
            {"patient_id": "123", "age": "65", "gender": "Male", ...},
            {"patient_id": "124", "age": "42", "gender": "Female", ...},
            ...
        ]
```

#### Step 2: Inferring Data Types

**Problem:** How do we know if "65" is a number or text?

**Solution:** Look at ALL values in a column and guess the type!

```python
def infer_cell_type(value):
    """Figure out what type ONE cell is"""
    
    # Is it empty? → string
    if value == "":
        return "string"
    
    # Is it "true" or "false"? → boolean
    if value.lower() in ["true", "false"]:
        return "boolean"
    
    # Can we convert it to a number? → number
    try:
        int(value)  # Try as whole number
        return "number"
    except:
        try:
            float(value)  # Try as decimal
            return "number"
        except:
            pass
    
    # Otherwise → string
    return "string"

# Examples:
infer_cell_type("65")     → "number"
infer_cell_type("true")   → "boolean"
infer_cell_type("Male")   → "string"
infer_cell_type("3.14")   → "number"
```

**Visual Example:**

```
Column: age_at_diagnosis
Values: ["65", "42", "71", "38", "55"]
         ↓     ↓     ↓     ↓     ↓
Types:  num   num   num   num   num
         └─────┴─────┴─────┴─────┘
            All numbers!
              ↓
    Column type = "number"
```

```
Column: gender
Values: ["Male", "Female", "Male", "Female"]
         ↓       ↓         ↓       ↓
Types:  str     str       str     str
         └───────┴─────────┴───────┘
            All strings!
              ↓
    Column type = "string"
```

#### Step 3: Creating the Database Table

**Convert types to SQL:**

```python
def sqlite_type_from_generic(generic_type):
    if generic_type == "number":
        return "REAL"      # SQL type for numbers
    elif generic_type == "boolean":
        return "INTEGER"   # SQL stores boolean as 0 or 1
    else:
        return "TEXT"      # SQL type for strings
```

**Example SQL Created:**

```sql
CREATE TABLE patient (
    patient_id REAL,           -- Was "number" type
    age_at_diagnosis REAL,     -- Was "number" type
    gender TEXT,               -- Was "string" type
    race TEXT,                 -- Was "string" type
    vital_status TEXT,         -- Was "string" type
    ...
);
```

#### Step 4: Inserting Data

**The code loops through all CSV rows and inserts them:**

```python
# For each row in CSV
for row in rows:
    cursor.execute(
        "INSERT INTO patient VALUES (?, ?, ?, ?)",
        [123, 65, "Male", "White"]  # The ? get replaced with these values
    )
```

**Why the `?` marks?**  
This is called "parameterization" - it's like using placeholders to prevent hackers from injecting bad SQL!

### Database Structure Created

```
┌─────────────────────────────────────────────────────┐
│  TABLE: patient (9 columns)                         │
├─────────────────────────────────────────────────────┤
│  patient_id          REAL    (e.g., 123)            │
│  centre_id           REAL    (e.g., 6)              │
│  cohort              TEXT    (e.g., "Waves1-2")     │
│  gender              TEXT    (e.g., "Male")         │
│  self_reported_race  TEXT    (e.g., "White")        │
│  self_reported_ethnicity TEXT (e.g., "HISPANIC")    │
│  vital_status        TEXT    (e.g., "Alive")        │
│  age_at_diagnosis    REAL    (e.g., 65)             │
│  specific_dx         TEXT    (e.g., "AML")          │
└─────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────┐
│  TABLE: sample (19 columns)                         │
├─────────────────────────────────────────────────────┤
│  patient_id          REAL    (links to patient)     │
│  sample_id           REAL                           │
│  eln2017_criteria    TEXT    (risk: Favorable/etc)  │
│  specimen_type       TEXT                           │
│  npm1                TEXT    (molecular marker)     │
│  flt3                TEXT    (molecular marker)     │
│  ... (13 more columns)                              │
└─────────────────────────────────────────────────────┘
```

**Relationship Between Tables:**

```
patient table              sample table
┌──────────────┐          ┌──────────────┐
│ patient_id   │◄─────────│ patient_id   │
│ age          │          │ risk_level   │
│ gender       │          │ npm1         │
└──────────────┘          └──────────────┘
      1                          *
   One patient           Many samples
                    (blood, bone marrow, etc.)
```

**Analogy:** Like a person (patient) can have multiple medical test results (samples).

---

#### Key Functions:

#### `infer_cell_type(value: str) -> str`
```python
Purpose: Determine the data type of a single cell value
Input: "65", "true", "AML", etc.
Output: "number", "boolean", or "string"

Logic Flow:
1. Check if empty → return "string"
2. Check if "true"/"false" (case-insensitive) → return "boolean"
3. Try parsing as integer → return "number"
4. Try parsing as float → return "number"
5. Default → return "string"

Example:
"65" → "number"
"true" → "boolean"
"AML with mutation" → "string"
```

#### `infer_column_type(values: List[str]) -> str`
```python
Purpose: Determine the DOMINANT type for an entire column
Input: ["65", "70", "42", "38"] (all values from a column)
Output: "number", "boolean", or "string"

Logic Flow:
1. Initialize flags: seen_numbers=True, seen_boolean=True
2. Loop through all non-empty values:
   - Get cell type
   - If ANY value is not a number → seen_numbers=False
   - If ANY value is not a boolean → seen_boolean=False
3. If all values are numbers → return "number"
4. If all values are booleans → return "boolean"
5. Default → return "string"

Why this matters:
- Determines SQL column type (TEXT, REAL, INTEGER)
- Affects what operators are allowed (>, =, CONTAINS, etc.)
```

#### `sqlite_type_from_generic(generic: str) -> str`
```python
Maps generic types to SQLite types:
"number" → "REAL"
"boolean" → "INTEGER"
"string" → "TEXT"
```

#### `read_csv_headers_and_types(csv_path: Path)`
```python
Purpose: Read CSV and infer schema

Process:
1. Open CSV file
2. Read headers: ["patient_id", "age_at_diagnosis", "gender", ...]
3. For each row:
   - Store all values per column
4. For each column:
   - Call infer_column_type() on all its values
   - Store the inferred type

Returns:
- headers: ["patient_id", "age_at_diagnosis", ...]
- type_map: {"patient_id": "number", "age_at_diagnosis": "number", "gender": "string"}
- rows: [{"patient_id": "1", "age": "65", ...}, ...]
```

#### `create_table_from_csv(conn, table_name, csv_path)`
```python
Purpose: Create a SQLite table and populate it

Steps:
1. Read CSV headers and infer types
2. Generate CREATE TABLE statement:
   CREATE TABLE patient (
     patient_id REAL,
     age_at_diagnosis REAL,
     gender TEXT,
     race TEXT,
     ...
   )
3. Execute CREATE TABLE
4. Insert all rows using executemany():
   INSERT INTO patient VALUES (?, ?, ?, ...)
5. Create index on patient_id for JOIN performance
6. Save metadata to schema_metadata.json
```

#### Database Schema Created:

**patient table** (9 columns):
```sql
CREATE TABLE patient (
  patient_id REAL,           -- Unique identifier
  centre_id REAL,            -- Research center ID
  cohort TEXT,               -- Study cohort (e.g., "Waves1-2")
  gender TEXT,               -- "Male" or "Female"
  self_reported_race TEXT,   -- "White", "Asian", etc.
  self_reported_ethnicity TEXT,  -- "HISPANIC", "NON-HISPANIC"
  vital_status TEXT,         -- "Alive" or "Deceased"
  age_at_diagnosis REAL,     -- Age when diagnosed
  specific_dx_at_inclusion TEXT  -- Diagnosis details
)
```

**sample table** (19 columns):
```sql
CREATE TABLE sample (
  patient_id REAL,           -- Foreign key to patient
  sample_id REAL,            -- Unique sample identifier
  eln2017_criteria TEXT,     -- Risk category: "Favorable", "Intermediate", "Adverse"
  days_to_specimen_collection REAL,
  specimen_type TEXT,
  npm1 TEXT,                 -- Molecular marker
  flt3 TEXT,                 -- Molecular marker
  ... (13 more molecular/clinical columns)
)
```

**Relationship:**
```
patient ←→ sample
   |           |
   └─ patient_id ─┘  (JOIN key)
```

---

## 3. 🔌 Data Access Layer

**Think of this as:** The librarian who fetches books for you 📖

The database layer provides simple functions to get data without worrying about connection details.

### 📁 File: `backend/db.py`

### Visual Overview:

```
Your Code                    db.py                    Database
┌──────────────┐          ┌──────────────┐          ┌──────────┐
│ "I need all  │          │              │          │          │
│ patients     │──query──▶│ fetch_all()  │──SQL────▶│ cohort.db│
│ over age 65" │          │              │          │          │
└──────────────┘          └──────────────┘          └──────────┘
                                 │                        │
                                 │◄──────results──────────┘
                                 │
                          [{id: 123, age: 70, ...},
                           {id: 124, age: 72, ...}]
```

### Main Functions Explained:

#### 1. `get_connection()` - Opens the database

```python
def get_connection():
    """Connect to the database file"""
    
    # Find the database file (cohort.db)
    db_path = get_db_path()
    
    # Connect to it
    conn = sqlite3.connect(db_path)
    
    # Make rows accessible by column name
    # Instead of row[0], row[1]... you can use row["patient_id"], row["age"]
    conn.row_factory = sqlite3.Row
    
    return conn
```

**Visual:**

```
Before row_factory:
row = [123, 65, "Male"]
age = row[1]  ← Have to remember position!

After row_factory:
row = {patient_id: 123, age: 65, gender: "Male"}
age = row["age"]  ← Much clearer!
```

#### 2. `fetch_all()` - Get multiple rows

```python
def fetch_all(sql, params):
    """Execute a query and get all results"""
    
    # Example call:
    # fetch_all("SELECT * FROM patient WHERE age > ?", [65])
    
    conn = get_connection()              # 1. Connect to database
    cursor = conn.execute(sql, params)   # 2. Run the SQL query
    rows = cursor.fetchall()             # 3. Get all result rows
    
    # 4. Convert each row to a Python dictionary
    results = [dict(row) for row in rows]
    
    return results
```

**Step-by-Step Example:**

```
Step 1: Connect
┌─────────────┐
│ cohort.db   │◄── Connection opened
└─────────────┘

Step 2: Execute SQL
SQL: "SELECT * FROM patient WHERE age > ?"
Params: [65]
     ↓
Actual query: "SELECT * FROM patient WHERE age > 65"

Step 3: Fetch results
Database returns:
┌────────────────────────────────────┐
│ patient_id │ age │ gender │ ...   │
├────────────────────────────────────┤
│    123     │ 70  │ Male   │ ...   │
│    124     │ 72  │ Female │ ...   │
│    125     │ 68  │ Male   │ ...   │
└────────────────────────────────────┘

Step 4: Convert to dictionaries
[
  {patient_id: 123, age: 70, gender: "Male", ...},
  {patient_id: 124, age: 72, gender: "Female", ...},
  {patient_id: 125, age: 68, gender: "Male", ...}
]
```

#### 3. `fetch_one()` - Get just one row

```python
def fetch_one(sql, params):
    """Get the first matching row (or None)"""
    
    conn = get_connection()
    cursor = conn.execute(sql, params)
    row = cursor.fetchone()  # Only get first row
    
    return dict(row) if row else None
```

**Example:**

```
SQL: "SELECT * FROM patient WHERE patient_id = ?"
Params: [123]

Returns:
{patient_id: 123, age: 70, gender: "Male", ...}

If no match found:
Returns: None
```

#### 4. `fetch_scalar()` - Get a single value

```python
def fetch_scalar(sql, params):
    """Get just one value (like a count)"""
    
    conn = get_connection()
    cursor = conn.execute(sql, params)
    row = cursor.fetchone()
    
    return row[0] if row else None  # Just the first column
```

**Use case:** Counting records

```
SQL: "SELECT COUNT(*) FROM patient WHERE gender = ?"
Params: ["Female"]

Database returns: (450,)  ← A tuple with one value

fetch_scalar extracts: 450  ← Just the number!
```

### Why Use These Functions?

**WITHOUT db.py (messy):**

```python
# You'd have to do this everywhere:
conn = sqlite3.connect("/path/to/cohort.db")
conn.row_factory = sqlite3.Row
cursor = conn.execute("SELECT * FROM patient WHERE age > ?", [65])
rows = cursor.fetchall()
results = [dict(row) for row in rows]
conn.close()
```

**WITH db.py (clean):**

```python
# Just one line:
results = fetch_all("SELECT * FROM patient WHERE age > ?", [65])
```

### Complete Example Flow:

```
Application needs data
         ↓
    fetch_all()
         ↓
   get_connection()
         ↓
    Connect to cohort.db
         ↓
    Execute SQL with params
         ↓
    Fetch rows
         ↓
    Convert to dictionaries
         ↓
    Return to application
         ↓
   Application uses data!
```

---

#### `get_db_path() -> Path`
```python
Purpose: Determine which database file to use

Logic:
1. Check environment variable DB_PATH
2. If set and relative → resolve against project root
3. If set and absolute → use as-is
4. Default → /path/to/project/cohort.db

Why: Allows different databases for testing vs production
```

#### `get_connection() -> sqlite3.Connection`
```python
Purpose: Create a database connection

Process:
1. Connect to database file
2. Set row_factory = sqlite3.Row
   (This makes rows accessible by column name, not just index)
3. Return connection

Example:
row = fetch_one("SELECT * FROM patient WHERE patient_id = ?", [123])
age = row["age_at_diagnosis"]  # ← Works because of row_factory
```

#### `fetch_all(sql: str, params: List[Any]) -> List[Dict]`
```python
Purpose: Execute query and return all results

Process:
1. Get database connection
2. Execute SQL with parameters (SAFE from SQL injection)
3. Fetch all rows
4. Convert each Row object to Python dict
5. Return list of dicts

Example:
sql = "SELECT * FROM patient WHERE age_at_diagnosis > ?"
params = [65]
results = fetch_all(sql, params)
# Returns: [{"patient_id": 123, "age": 70, ...}, {...}, ...]
```

#### `fetch_one(sql: str, params: List[Any]) -> Dict`
```python
Similar to fetch_all but returns only first row or None
```

#### `fetch_scalar(sql: str, params: List[Any]) -> Any`
```python
Purpose: Get a single value (e.g., COUNT)

Example:
sql = "SELECT COUNT(*) FROM patient WHERE gender = ?"
count = fetch_scalar(sql, ["Female"])
# Returns: 450 (just the number, not a dict)
```

---

## 4. 📋 Schema Management

**Think of this as:** The catalog that lists all available books and their categories 📚

The schema tells us what columns exist in our database and what type of data they hold.

### 📁 File: `backend/schema.py` + `schema_metadata.json`

### What is Schema Metadata?

It's a JSON file that describes your database structure:

```json
{
  "patient": [
    {"name": "patient_id", "type": "number"},
    {"name": "age_at_diagnosis", "type": "number"},
    {"name": "gender", "type": "string"},
    {"name": "race", "type": "string"}
  ],
  "sample": [
    {"name": "patient_id", "type": "number"},
    {"name": "eln2017_criteria", "type": "string"},
    {"name": "npm1", "type": "string"}
  ]
}
```

### Visual Representation:

```
schema_metadata.json
┌─────────────────────────────────────────────────────────┐
│                                                         │
│  patient table                                          │
│  ┌────────────────────┬──────────┐                     │
│  │ Column Name        │ Type     │                     │
│  ├────────────────────┼──────────┤                     │
│  │ patient_id         │ number   │ ← Can use >, <, =   │
│  │ age_at_diagnosis   │ number   │ ← Can use >, <, =   │
│  │ gender             │ string   │ ← Can use =, CONTAINS│
│  │ race               │ string   │ ← Can use =, CONTAINS│
│  └────────────────────┴──────────┘                     │
│                                                         │
│  sample table                                           │
│  ┌────────────────────┬──────────┐                     │
│  │ Column Name        │ Type     │                     │
│  ├────────────────────┼──────────┤                     │
│  │ patient_id         │ number   │                     │
│  │ eln2017_criteria   │ string   │                     │
│  │ npm1               │ string   │                     │
│  └────────────────────┴──────────┘                     │
└─────────────────────────────────────────────────────────┘
```

### Why Do We Need This?

#### 1. **Validation** - Make sure columns exist

```python
User asks for: "patients with wbc_count > 10000"
                               ↓
Schema check: "wbc_count" not in schema!
                               ↓
Return error: "❌ WBC count is not available in this database"
```

#### 2. **Operator Validation** - Make sure operations make sense

```python
Query: "gender > 50"  ← Doesn't make sense!
         ↓
Schema says: gender is "string" type
         ↓
Operators for strings: =, !=, CONTAINS, STARTS_WITH, ENDS_WITH
         ↓
">" is NOT allowed for strings!
         ↓
Return error: "Operator > not allowed for string type"
```

**Valid examples:**

```
✅ age > 50          (number, operator ">")
✅ gender = "Male"   (string, operator "=")
✅ name CONTAINS "Smith"  (string, operator "CONTAINS")
✅ age BETWEEN 40 AND 60  (number, operator "BETWEEN")

❌ gender > 50       (string can't use ">")
❌ age CONTAINS 50   (number can't use "CONTAINS")
```

### The `load_schema_metadata()` Function

```python
def load_schema_metadata():
    """Load the schema file and return it"""
    
    # 1. Check if file exists
    if not file_exists:
        raise Error("Schema file not found! Run setup_db.py first")
    
    # 2. Read the JSON file
    with open("schema_metadata.json") as f:
        schema = json.load(f)
    
    # 3. Return the structure
    return schema
```

### How It's Used:

```
User Query
    ↓
LLM extracts: table="patient", column="age_at_diagnosis", operator=">="
    ↓
Query Builder checks schema:
    1. Does "patient" table exist? ✅
    2. Does "age_at_diagnosis" column exist in patient table? ✅
    3. What type is it? → "number"
    4. Is ">=" allowed for numbers? ✅
    ↓
All valid! Continue building SQL
```

---
```python
Purpose: Load the schema metadata JSON file

Returns structure:
{
  "patient": [
    {"name": "patient_id", "type": "number"},
    {"name": "age_at_diagnosis", "type": "number"},
    {"name": "gender", "type": "string"},
    ...
  ],
  "sample": [
    {"name": "patient_id", "type": "number"},
    {"name": "eln2017_criteria", "type": "string"},
    {"name": "npm1", "type": "string"},
    ...
  ]
}

Why this matters:
- Validates that user queries reference real columns
- Determines which operators are allowed
- Enables auto-completion suggestions`
```

---

## 5. 🌐 Backend API Layer - The Heart of the Application

**Think of this as:** A restaurant 🍽️
- **You (user)** place an order (query)
- **Waiter (API endpoint)** takes your order
- **Kitchen (LLM & Database)** prepares your food (results)
- **Waiter** brings it back to you

### 📁 File: `backend/app.py`

This is the **MAIN SERVER** - the central hub that coordinates everything!

---

### 🚀 Part 1: Setting Up the Server

```python
from flask import Flask, request, jsonify
from flask_cors import CORS

# Create the Flask application
app = Flask(__name__)

# Enable CORS - allows frontend to talk to backend
CORS(app, resources={r"/api/*": {"origins": "*"}})
```

#### What is CORS? 🌐

**The Problem:**
```
Your computer runs TWO separate servers:

Frontend:  http://localhost:5173  ← React app
Backend:   http://localhost:5003  ← Flask API
              ↑
      Different ports = Different "origins"
```

**Without CORS:**
```
Frontend: "Hey backend, I want some data!"
          ─────────────────▶
Backend:  "Who are you? I don't know you!"
          ◀─────────────────
          ❌ Request BLOCKED by browser
```

**With CORS:**
```
Frontend: "Hey backend, I want some data!"
          ─────────────────▶
Backend:  "I trust you! Here's the data!"
          ◀─────────────────
          ✅ Request ALLOWED
```

---

### 🎯 Part 2: The Main Endpoint - Where All Queries Come In

```python
@app.route("/api/cohort", methods=["POST"])
def cohort():
    """
    This ONE function handles EVERY search query!
    It's like the main entrance to a building.
    """
```

**Big Picture Flow:**

```
        Frontend                          Backend
┌──────────────────────┐         ┌──────────────────────┐
│                      │         │                      │
│  User types:         │         │   Flask Server       │
│  "elderly patients"  │         │   (app.py)          │
│                      │         │                      │
│  [Run Button]        │         │   cohort()          │
│         │            │         │   function          │
│         ▼            │         │                      │
│  Click!              │         │                      │
│         │            │         │                      │
│         │  POST      │         │                      │
│         └────────────┼────────▶│  Receives request   │
│                      │         │                      │
│   Payload:           │         │                      │
│   {                  │         │                      │
│     "query":         │         │                      │
│       "elderly...",  │         │                      │
│     "page": 1        │         │                      │
│   }                  │         │                      │
└──────────────────────┘         └──────────────────────┘
```

---

### 📝 Part 3: Step-by-Step - What Happens Inside cohort()

Let me break down EVERY step with simple examples!

---

#### **STEP 1: Receive and Parse the Request** 📥

```python
# Get the JSON data from the request
payload = request.get_json()

# Extract the important parts
user_query = payload.get("query", "")         
page = int(payload.get("page", 1))            
page_size = int(payload.get("pageSize", 20))  
clarifications = payload.get("clarifications", [])
```

**Real Example:**

```
What comes in:
┌─────────────────────────────────────┐
│ {                                   │
│   "query": "elderly patients",      │
│   "page": 1,                        │
│   "pageSize": 20,                   │
│   "clarifications": []              │
│ }                                   │
└─────────────────────────────────────┘
         │
         ▼ EXTRACT ▼
         │
┌─────────────────────────────────────┐
│ user_query = "elderly patients"     │
│ page = 1                            │
│ page_size = 20                      │
│ clarifications = []                 │
└─────────────────────────────────────┘
```

**Why each piece matters:**
- `user_query`: What the user wants to search for
- `page`: Which page of results (1st page, 2nd page, etc.)
- `page_size`: How many results per page (usually 20)
- `clarifications`: Answers to previous questions (empty on first try)

---

#### **STEP 2: Set Up Debug Information** 🐛

```python
debug = {
    "user_query": user_query,
    "page": page,
    "page_size": page_size,
    "clarifications": clarifications,
    "llm_mode": "GEMINI",  # or "MOCK"
    "llm_model": "gemini-2.5-flash"
}
```

**Why?** So you can see EXACTLY what happened if something breaks!

Think of it like a flight recorder 🛫 - it records everything so you can review it later.

---

#### **STEP 3: Load the Database Schema** 📚

```python
schema_metadata = load_schema_metadata()
```

This loads information about what's IN the database:

```
schema_metadata = {
  "patient": [
    {"name": "patient_id", "type": "number"},
    {"name": "age_at_diagnosis", "type": "number"},
    {"name": "gender", "type": "string"},
    ...
  ],
  "sample": [
    {"name": "eln2017_criteria", "type": "string"},
    {"name": "npm1", "type": "string"},
    ...
  ]
}
```

**Think of it as:** A menu in a restaurant 📋
- You can only order what's on the menu
- The schema lists what columns exist
- If you ask for something not on the menu → error!

---

#### **STEP 4: Ask the LLM Brain to Understand the Query** 🧠

```python
conversation_state = {
    "clarifications": clarifications,  # ← User's previous answers (if any)
    "original_query": user_query
}

filters = get_filters_from_llm(user_query, schema_metadata, conversation_state)
```

**This is THE MAGIC MOMENT!** ✨

**IMPORTANT:** The LLM processes clarifications **INSIDE** this function, not after!

Here's what happens inside `get_filters_from_llm()`:

```
┌─────────────────────────────────────────────────────────────┐
│         Inside get_filters_from_llm()                       │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  PHASE 1: Process Clarifications                           │
│  ─────────────────────────────                             │
│  If clarifications exist:                                   │
│    → Convert them to filter conditions                      │
│    → Mark those columns as "already handled"                │
│                                                             │
│  PHASE 2: Check for Unsupported Terms                      │
│  ───────────────────────────────────                        │
│  Scan query for "wbc", "platelet", etc.                     │
│  If found:                                                  │
│    → Return {has_warnings: true, warnings: [...]}           │
│    → EXIT (don't continue!)                                 │
│                                                             │
│  PHASE 3: Check for Ambiguous Terms                        │
│  ──────────────────────────────────                         │
│  Scan query for "elderly", "young", "high risk", etc.       │
│  BUT skip columns already clarified!                        │
│  If found:                                                  │
│    → Return {requires_clarification: true, questions: [...]}│
│    → EXIT (don't continue!)                                 │
│                                                             │
│  PHASE 4: Parse Explicit Filters                           │
│  ───────────────────────────────                            │
│  Extract clear terms: "over 70", "female", "NPM1", etc.     │
│  Build filter conditions                                    │
│                                                             │
│  PHASE 5: Return Ready Filters                             │
│  ──────────────────────────────                             │
│  Return {conditions: [...], requires_clarification: false}  │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

**Example Flow - First Call (No Clarifications):**

```
User types: "elderly patients"
                ↓
conversation_state = {
    clarifications: [],  ← Empty!
    original_query: "elderly patients"
}
                ↓
get_filters_from_llm() executes:
                ↓
PHASE 1: clarifications = [] → Skip
                ↓
PHASE 2: No "wbc" or "platelet" → Continue
                ↓
PHASE 3: Found "elderly"! → AMBIGUOUS!
                ↓
Returns: {
    requires_clarification: true,
    clarification_questions: ["What age for 'elderly'?"],
    clarification_fields: [{column: "age_at_diagnosis", options: [60, 65, 70]}]
}
                ↓
    Backend sends this to frontend
                ↓
    Frontend shows dialog
                ↓
    User selects [65]
```

**Example Flow - Second Call (With Clarifications):**

```
User clicks [65] in dialog
                ↓
Frontend sends NEW request:
{
    query: "elderly patients",
    clarifications: [
        {column: "age_at_diagnosis", value: "65"}
    ]
}
                ↓
conversation_state = {
    clarifications: [{column: "age_at_diagnosis", value: "65"}],  ← Has answer!
    original_query: "elderly patients"
}
                ↓
get_filters_from_llm() executes:
                ↓
PHASE 1: Process clarifications
    - Found: column="age_at_diagnosis", value="65"
    - Create condition: {column: "age_at_diagnosis", operator: ">=", value: 65}
    - Mark "age_at_diagnosis" as ALREADY HANDLED
                ↓
PHASE 2: No unsupported terms → Continue
                ↓
PHASE 3: Check for ambiguous terms
    - Found "elderly" in query
    - BUT "age_at_diagnosis" already in clarified_columns → SKIP IT!
    - No more ambiguous terms
                ↓
PHASE 4: Parse other filters
    - Look for "female", "npm1", etc. (none found)
                ↓
PHASE 5: Return ready filters
Returns: {
    requires_clarification: false,
    has_warnings: false,
    conditions: [
        {table: "patient", column: "age_at_diagnosis", operator: ">=", value: 65}
    ]
}
```

**So the answer to your question:**
- ✅ YES - Clarifications are processed INSIDE the LLM function
- ✅ YES - It checks again for warnings and ambiguities
- ✅ BUT - It SKIPS columns that were already clarified
- ✅ The response is NEW filters with clarifications already applied

The LLM can return **3 different types** of responses:

---

##### **Response Type 1: ❌ ERROR - Unsupported Term**

```python
{
  "has_warnings": True,
  "warnings": [
    "❌ Cannot search by: white blood cell count",
    "This database does not contain lab values",
    "✅ Try: age, gender, risk category..."
  ]
}
```

**Visual Flow:**

```
User query: "patients with high WBC"
                ↓
LLM checks: Is "WBC" in the schema?
                ↓
           ❌ NO! Not in database
                ↓
        Return warning message
                ↓
    Backend returns HTTP 400 error
                ↓
    Frontend shows amber warning box
```

**What happens next:** The function STOPS here and returns the error to the user.

---

##### **Response Type 2: ❓ NEEDS CLARIFICATION**

```python
{
  "requires_clarification": True,
  "clarification_questions": [
    "You said 'elderly'. What minimum age do you mean?"
  ],
  "clarification_fields": [
    {
      "column": "age_at_diagnosis",
      "question": "What minimum age?",
      "suggested_options": [60, 65, 70]
    }
  ],
  "conditions": [],
  "logical_operator": "AND"
}
```

**Visual Flow:**

```
User query: "elderly patients"
                ↓
    LLM: "I don't know what 'elderly' means!"
                ↓
    Returns clarification request
                ↓
    Backend sends it to frontend
                ↓
    Frontend shows dialog:
    
    ┌──────────────────────────────┐
    │ What age for 'elderly'?      │
    │                              │
    │  [60]  [65]  [70]           │
    └──────────────────────────────┘
                ↓
    User clicks [65]
                ↓
    Frontend sends new request with:
    clarifications: [{column: "age", value: "65"}]
                ↓
    Process starts over (back to STEP 1)
```

**What happens next:** Function STOPS and waits for user to answer.

---

##### **Response Type 3: ✅ READY - Clear Query**

```python
{
  "requires_clarification": False,
  "has_warnings": False,
  "conditions": [
    {
      "table": "patient",
      "column": "age_at_diagnosis",
      "operator": ">=",
      "value": 65,
      "value_type": "number"
    }
  ],
  "logical_operator": "AND"
}
```

**Visual:**

```
User query: "patients over 70"
                ↓
    LLM: "That's clear! Over 70 means age > 70"
                ↓
    Returns ready-to-execute filter:
    
    ┌─────────────────────────────┐
    │ table: "patient"            │
    │ column: "age_at_diagnosis"  │
    │ operator: ">"               │
    │ value: 70                   │
    └─────────────────────────────┘
                ↓
    Continue to next step!
```

---

#### **STEP 5: Safety Check - Apply Clarifications** 🔧

```python
filters = apply_clarifications(filters, clarifications)
```

**WAIT! Didn't we already process clarifications in STEP 4?** 🤔

**YES!** This is a **backup/safety function** that handles edge cases.

**Why it exists:**
- In STEP 4, the LLM function processes clarifications internally
- BUT this function exists as a safety net for any conditions that might have `value: None`
- In practice, when using the LLM correctly, this function usually does nothing

**What it does (if needed):**

```
IF any condition has value: None
AND that column exists in clarifications
THEN fill in the value

Example (rare edge case):
┌───────────────────────────────────┐
│ conditions: [                     │
│   {                               │
│     column: "age_at_diagnosis",   │
│     value: None,          ← EMPTY!│
│     operator: ">="                │
│   }                               │
│ ]                                 │
└───────────────────────────────────┘

User's clarification:
┌───────────────────────────────────┐
│ clarifications: [                 │
│   {                               │
│     column: "age_at_diagnosis",   │
│     value: "65"                   │
│   }                               │
│ ]                                 │
└───────────────────────────────────┘
         ↓ MERGE ↓
         
AFTER applying:
┌───────────────────────────────────┐
│ conditions: [                     │
│   {                               │
│     column: "age_at_diagnosis",   │
│     value: 65,        ← FILLED IN!│
│     operator: ">="                │
│   }                               │
│ ]                                 │
└───────────────────────────────────┘
```

**In reality:**
- When clarifications are passed to `get_filters_from_llm()` in STEP 4
- They are ALREADY converted to conditions with values
- So this function usually just passes the filters through unchanged
- It's a safety net! 🛡️

---

#### **STEP 6: Check for Warnings** ⚠️

```python
if filters.get("has_warnings"):
    warning_message = "\n".join(filters.get("warnings"))
    return jsonify({"error": warning_message}), 400
    # ↑ STOPS HERE! Returns error
```

**What this checks:**

Remember in STEP 4, the LLM could return `has_warnings: true`? This is where we catch it!

```
filters = {
    has_warnings: true,
    warnings: [
        "❌ Cannot search by: white blood cell count",
        "Try: age, gender, risk..."
    ]
}
        ↓
This IF statement catches it!
        ↓
Combines all warnings into one message
        ↓
Returns HTTP 400 error to frontend
        ↓
    FUNCTION ENDS HERE
    (No SQL query is built)
```

**Flow:**

```
If has_warnings = True:
        ↓
Join all warning messages with newlines
"❌ Cannot search by: white blood cell count
This database does not contain lab values
✅ Try searching by: age, gender..."
        ↓
Return HTTP 400 (error status code)
        ↓
    FUNCTION ENDS
    Frontend displays amber error box
```

---

#### **STEP 7: Check if Still Needs More Clarification** ❓

```python
if filters.get("requires_clarification"):
    return jsonify({
        "requires_clarification": True,
        "clarification_questions": [...],
        "clarification_fields": [...]
    })
    # ↑ STOPS HERE! Sends dialog data
```

**What this checks:**

The LLM in STEP 4 might have found MORE ambiguous terms that still need answers!

**Example - Multiple Ambiguous Terms:**

```
User query: "elderly patients with high risk"
                ↓
STEP 4: LLM finds TWO ambiguous terms:
    1. "elderly" → needs clarification
    2. "high risk" → needs clarification
                ↓
filters = {
    requires_clarification: true,
    clarification_questions: [
        "What age for 'elderly'?",
        "What risk for 'high risk'?"
    ],
    clarification_fields: [
        {column: "age_at_diagnosis", options: [60, 65, 70]},
        {column: "eln2017_criteria", options: ["Adverse", "IntermediateOrAdverse"]}
    ]
}
                ↓
This IF catches it!
                ↓
Returns dialog data to frontend
                ↓
    FUNCTION ENDS
    Frontend shows modal with BOTH questions
                ↓
User answers both:
    - elderly → 65
    - high risk → Adverse
                ↓
Frontend sends NEW request with both clarifications
                ↓
Process starts over from STEP 1
```

**Flow:**

```
If requires_clarification = True:
        ↓
Package all questions and fields
        ↓
Return to frontend (HTTP 200, not an error!)
        ↓
    FUNCTION ENDS
    (Frontend will show dialog)
    (User will answer)
    (Then frontend will call /api/cohort AGAIN)
```

---

#### **STEP 8: Build the SQL Query** 🏗️

**If we reached here, it means:**
- ✅ No warnings (STEP 6 passed)
- ✅ No clarifications needed (STEP 7 passed)
- ✅ We have complete, valid filters
- ✅ Ready to query the database!

```python
try:
    sql_parts = build_join_sql(filters, page, page_size, schema_metadata)
except InvalidCondition as exc:
    return jsonify({"error": str(exc)}), 400
```

**What this does:** Converts filters into actual SQL!

```
Input (filters):
┌─────────────────────────────────────┐
│ conditions: [                       │
│   {                                 │
│     table: "patient",               │
│     column: "age_at_diagnosis",     │
│     operator: ">=",                 │
│     value: 65                       │
│   }                                 │
│ ]                                   │
└─────────────────────────────────────┘
         ↓ BUILD SQL ↓
         
Output (sql_parts):
┌─────────────────────────────────────┐
│ sql: "SELECT p.*, s.*               │
│       FROM patient p                │
│       JOIN sample s                 │
│       WHERE p.age_at_diagnosis >= ? │
│       LIMIT 20 OFFSET 0"            │
│                                     │
│ params: [65, 20, 0]                 │
│                                     │
│ count_sql: "SELECT COUNT(*)         │
│             FROM patient p          │
│             WHERE p.age >= ?"       │
│                                     │
│ count_params: [65]                  │
└─────────────────────────────────────┘
```

**Notice:** The `?` symbols! These are placeholders that get filled in with `params`.

**Why use `?` instead of putting values directly?**
- ✅ **SAFE** from SQL injection attacks
- ✅ Database can optimize the query
- ✅ Values are properly escaped

---

#### **STEP 9: Execute Database Queries** 💾

```python
# First: Count how many total patients match
total_patients = fetch_scalar(sql_parts["count_sql"], sql_parts["count_params"])

# Second: Get the actual patient data (just 20 for this page)
rows = fetch_all(sql_parts["sql"], sql_parts["params"])
```

**Visual:**

```
COUNT Query:
"SELECT COUNT(*) FROM patient WHERE age >= ?"
params: [65]
         ↓
Database returns: 87
         ↓
total_patients = 87


DATA Query:
"SELECT * FROM patient WHERE age >= ? LIMIT 20 OFFSET 0"
params: [65, 20, 0]
         ↓
Database returns 20 rows:
[
  {patient_id: 123, age: 70, gender: "Male", ...},
  {patient_id: 124, age: 71, gender: "Female", ...},
  {patient_id: 125, age: 68, gender: "Male", ...},
  ...17 more rows...
]
         ↓
rows = [20 patient dictionaries]
```

---

#### **STEP 10: Calculate Summary Statistics** 📊

```python
summary = build_summary(rows, schema_metadata)
```

**What it calculates:**

```
Input: 20 patient rows
         ↓
Extract all ages: [70, 71, 68, 75, 72, 69, 73, 74, 76, ...]
         ↓
Calculate:
  - Minimum: 65
  - Maximum: 89
  - Average: 74.2
         ↓
Count genders: {Male: 12, Female: 8}
         ↓
Output:
{
  "age_min": 65,
  "age_max": 89,
  "age_avg": 74.2,
  "gender_counts": {
    "Male": 12,
    "Female": 8
  }
}
```

---

#### **STEP 11: Package Everything and Return** 📦

```python
total_pages = math.ceil(total_patients / page_size)  # 87 / 20 = 5 pages

patients = sorted(rows, key=lambda r: r.get("match_confidence", 0), reverse=True)

return jsonify({
    "requires_clarification": False,
    "filters": filters.get("conditions", []),
    "logical_operator": "AND",
    "sql": sql_parts["sql"],
    "total_patients": 87,
    "page": 1,
    "pageSize": 20,
    "total_pages": 5,
    "summary": summary,
    "patients": patients,  # 20 patient records
    "debug": debug
})
```

**Final JSON Response:**

```json
{
  "requires_clarification": false,
  "filters": [
    {
      "table": "patient",
      "column": "age_at_diagnosis",
      "operator": ">=",
      "value": 65
    }
  ],
  "logical_operator": "AND",
  "sql": "SELECT p.*, s.* FROM patient p...",
  "total_patients": 87,
  "page": 1,
  "pageSize": 20,
  "total_pages": 5,
  "summary": {
    "age_min": 65,
    "age_max": 89,
    "age_avg": 74.2,
    "gender_counts": {"Male": 12, "Female": 8}
  },
  "patients": [
    {patient_id: 123, age: 70, ...},
    {patient_id: 124, age: 71, ...},
    ...18 more...
  ],
  "debug": {...}
}
```

---

### 🎬 Complete Flow Diagram

```
┌──────────────────────────────────────────────────────────┐
│              POST /api/cohort                            │
│           (User clicks "Run" button)                     │
└────────────────────┬─────────────────────────────────────┘
                     │
        ┌────────────┼────────────┐
        │            │            │
        ▼            ▼            ▼
   STEP 1       STEP 2       STEP 3
   Parse       Setup        Load
   Request     Debug        Schema
        │            │            │
        └────────────┼────────────┘
                     │
                     ▼
                  STEP 4
              Call LLM Brain
                     │
        ┌────────────┼────────────┐
        │            │            │
        ▼            ▼            ▼
    Has Error?  Need Clarify?  Ready?
        │            │            │
        ▼            ▼            │
    Return       Return           │
    Error        Dialog           │
    (HTTP 400)   Data            │
        │            │            │
        └──── STOP ──┘            │
                                  ▼
                              STEP 5
                          Apply Clarifications
                                  │
                                  ▼
                              STEP 6
                         Check Warnings
                                  │
                                  ▼
                              STEP 7
                      Check if Still Needs Clarify
                                  │
                                  ▼
                              STEP 8
                           Build SQL Query
                                  │
                                  ▼
                              STEP 9
                        Execute in Database
                                  │
                    ┌─────────────┴─────────────┐
                    ▼                           ▼
              Get COUNT(*)              Get ACTUAL DATA
              total = 87                  20 rows
                    │                           │
                    └─────────────┬─────────────┘
                                  ▼
                              STEP 10
                        Calculate Summary
                        (min, max, avg, counts)
                                  │
                                  ▼
                              STEP 11
                        Package Everything
                          Return JSON
                                  │
                                  ▼
                            Frontend
                         Displays Results!
```

---

### 🎓 Key Takeaways

1. **The function is a decision tree** - it checks conditions and takes different paths
2. **It can return 3 things:**
   - ❌ Error message
   - ❓ Clarification request
   - ✅ Patient results

3. **Safety first:** All database queries use parameterized statements (`?` placeholders)

4. **Debug info:** Everything is tracked so you can see what happened

5. **Pagination:** Only returns 20 patients at a time, but tells you the total count

---

#### Flask Application Initialization:
```python
app = Flask(__name__)
CORS(app, resources={r"/api/*": {"origins": "*"}})
# ↑ Allows frontend (port 5173) to call backend (port 5003)
```

#### `apply_clarifications(filters, clarifications)`
```python
Purpose: Merge user's clarification answers into filter conditions

Input Example:
filters = {
  "conditions": [
    {"column": "age_at_diagnosis", "value": None, "operator": ">="},  ← No value yet
  ]
}
clarifications = [
  {"column": "age_at_diagnosis", "value": "65"}  ← User answered
]

Process:
1. Extract clarified column names
2. Loop through each condition
3. If condition.value is None AND column was clarified:
   - Fill in the value from clarification
   - Update operator if provided
   - Update table if provided
4. Mark requires_clarification = False

Output:
filters = {
  "conditions": [
    {"column": "age_at_diagnosis", "value": 65, "operator": ">="},  ← Now has value!
  ],
  "requires_clarification": False
}
```

#### `build_summary(rows, schema_metadata)`
```python
Purpose: Calculate statistics from result rows

Process:
1. Find age column (any column with "age" in name)
2. Extract all age values from rows
3. Calculate: min, max, average
4. Find gender column
5. Count occurrences: {"Female": 45, "Male": 42}

Returns:
{
  "age_min": 22,
  "age_max": 75,
  "age_avg": 58.3,
  "gender_counts": {"Female": 45, "Male": 42}
}
```

#### Main API Endpoint: `POST /api/cohort`

This is the **HEART** of the application. Every query goes through here.

```python
@app.route("/api/cohort", methods=["POST"])
def cohort():
```

**Step-by-Step Execution:**

##### STEP 1: Parse Request
```python
payload = request.get_json()
user_query = payload.get("query", "")           # "elderly patients with AML"
page = int(payload.get("page", 1))              # 1
page_size = int(payload.get("pageSize", 20))    # 20
clarifications = payload.get("clarifications", [])  # [] or [{column: ..., value: ...}]
```

##### STEP 2: Initialize Debug Info
```python
debug = {
  "user_query": "elderly patients with AML",
  "page": 1,
  "page_size": 20,
  "clarifications": [],
  "llm_mode": "GEMINI" or "MOCK",
  "llm_model": "gemini-2.5-flash"
}
```

##### STEP 3: Load Schema
```python
schema_metadata = load_schema_metadata()
# Loads: {"patient": [...], "sample": [...]}
```

##### STEP 4: Call LLM to Extract Filters
```python
conversation_state = {
  "clarifications": [],
  "original_query": "elderly patients with AML"
}

filters = get_filters_from_llm(user_query, schema_metadata, conversation_state)
# ↓ Returns one of three possible structures:
```

**Possible Return 1: Needs Clarification**
```python
{
  "requires_clarification": True,
  "clarification_questions": ["You said 'elderly'. What minimum age?"],
  "clarification_fields": [
    {
      "column": "age_at_diagnosis",
      "table": "patient",
      "question": "What minimum age do you mean by 'elderly'?",
      "suggested_options": [60, 65, 70]
    }
  ],
  "conditions": [],
  "logical_operator": "AND"
}
```

**Possible Return 2: Has Warnings (Unsupported Terms)**
```python
{
  "has_warnings": True,
  "warnings": [
    "❌ Cannot search by: white blood cell count",
    "This database does not contain individual lab values.",
    "✅ Try searching by: age, gender, race, ..."
  ],
  "requires_clarification": False,
  "conditions": [],
  "logical_operator": "AND"
}
```

**Possible Return 3: Ready to Execute**
```python
{
  "requires_clarification": False,
  "has_warnings": False,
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
      "column": "specific_dx_at_inclusion",
      "operator": "CONTAINS",
      "value": "AML",
      "value_type": "string"
    }
  ],
  "logical_operator": "AND"
}
```

##### STEP 5: Apply Clarifications (if any)
```python
filters = apply_clarifications(filters, clarifications)
# Merges user's answers into filter conditions
```

##### STEP 6: Check for Warnings
```python
if filters.get("has_warnings"):
    warning_message = "\n".join(filters.get("warnings", []))
    return jsonify({"error": warning_message, "debug": debug}), 400
    # ← Stops execution, returns 400 error to frontend
```

##### STEP 7: Check if Clarification Needed
```python
if filters.get("requires_clarification"):
    return jsonify({
        "requires_clarification": True,
        "clarification_questions": [...],
        "clarification_fields": [...],
        "conversation_state": conversation_state,
        "debug": debug
    })
    # ← Stops execution, frontend shows dialog
```

##### STEP 8: Build SQL Query
```python
try:
    sql_parts = build_join_sql(filters, page, page_size, schema_metadata)
except InvalidCondition as exc:
    return jsonify({"error": str(exc), "debug": debug}), 400

# sql_parts = {
#   "sql": "SELECT p.*, s.*, 1.0 as match_confidence FROM patient p JOIN sample s ...",
#   "params": [65, "%AML%", 20, 0],
#   "count_sql": "SELECT COUNT(DISTINCT p.patient_id) FROM patient p JOIN sample s ...",
#   "count_params": [65, "%AML%"]
# }
```

##### STEP 9: Execute Database Queries
```python
# Get total count
total_patients = fetch_scalar(sql_parts["count_sql"], sql_parts["count_params"])
# Returns: 87

# Get actual patient data (paginated)
rows = fetch_all(sql_parts["sql"], sql_parts["params"])
# Returns: [{patient_id: 123, age: 70, gender: "Male", ...}, {...}, ...]  (20 rows)
```

##### STEP 10: Build Summary Statistics
```python
summary = build_summary(rows, schema_metadata)
# Returns: {age_min: 65, age_max: 89, age_avg: 74.2, gender_counts: {...}}
```

##### STEP 11: Sort and Return Results
```python
patients = sorted(rows, key=lambda r: r.get("match_confidence", 0), reverse=True)

return jsonify({
    "requires_clarification": False,
    "filters": filters.get("conditions", []),
    "logical_operator": "AND",
    "sql": sql_parts["sql"],
    "total_patients": 87,
    "page": 1,
    "pageSize": 20,
    "total_pages": 5,
    "summary": summary,
    "patients": patients,  # Array of 20 patient records
    "debug": debug
})
```

---

## 6. 🧠 LLM Processing Engine

**Think of this as:** A smart translator who converts English to database language 🌐➡️💾

### 📁 File: `backend/llm.py`

This is the **BRAIN** of the application. It reads your natural language query and figures out what you want.

### Two Modes:

```
┌────────────────────────────────────────────────────────┐
│  MODE 1: GEMINI (AI-Powered)                          │
│  Uses Google's Gemini AI                              │
│  Smarter, understands complex queries                 │
│  Requires API key                                     │
└────────────────────────────────────────────────────────┘

┌────────────────────────────────────────────────────────┐
│  MODE 2: MOCK (Pattern Matching)                      │
│  Uses regex patterns and keywords                     │
│  Simple, no API needed                                │
│  Good for common queries                              │
└────────────────────────────────────────────────────────┘
```

### Main Function: `get_filters_from_llm()`

This function goes through **4 PHASES**:

```
┌──────────────────────────────────────────────────────┐
│  PHASE 1: Process Clarifications                     │
│  (if user already answered questions)                │
└──────────────────────────────────────────────────────┘
                      ↓
┌──────────────────────────────────────────────────────┐
│  PHASE 2: Check for Unsupported Terms                │
│  (like "WBC count" which doesn't exist)              │
└──────────────────────────────────────────────────────┘
                      ↓
┌──────────────────────────────────────────────────────┐
│  PHASE 3: Check for Ambiguous Terms                  │
│  (like "elderly" - need to ask what age?)            │
└──────────────────────────────────────────────────────┘
                      ↓
┌──────────────────────────────────────────────────────┐
│  PHASE 4: Parse Explicit Filters                     │
│  (like "over 65", "female", "AML")                   │
└──────────────────────────────────────────────────────┘
```

---

### PHASE 1: Processing Clarifications

**When does this run?** After user answers clarification questions.

**Example:**

```
First request:
User types: "elderly patients"
         ↓
No clarifications yet

Second request:
User types: "elderly patients"
Clarifications: [{column: "age_at_diagnosis", value: "65"}]
         ↓
NOW we process the clarification!
```

**Code flow:**

```python
def get_filters_from_llm(user_query, schema_metadata, conversation_state):
    clarifications = conversation_state.get("clarifications", [])
    conditions = []
    
    # Loop through each clarification
    for item in clarifications:
        column = item.get("column")      # "age_at_diagnosis"
        value = item.get("value")        # "65" or "18-35" or "18+"
        
        # Handle different age formats
        if column == "age_at_diagnosis":
            if value == "18+":
                # age >= 18
                conditions.append({
                    "column": "age_at_diagnosis",
                    "operator": ">=",
                    "value": 18
                })
            elif "-" in value:  # "18-35"
                parts = value.split("-")
                # age >= 18 AND age <= 35
                conditions.append({"operator": ">=", "value": int(parts[0])})
                conditions.append({"operator": "<=", "value": int(parts[1])})
            else:  # "65"
                # age >= 65
                conditions.append({"operator": ">=", "value": int(value)})
```

**Visual transformation:**

```
Input: value = "18-35"
         ↓
    Split by "-"
         ↓
    ["18", "35"]
         ↓
Create TWO conditions:
┌──────────────────────────────────┐
│ Condition 1:                     │
│ age_at_diagnosis >= 18           │
└──────────────────────────────────┘
┌──────────────────────────────────┐
│ Condition 2:                     │
│ age_at_diagnosis <= 35           │
└──────────────────────────────────┘
         ↓
    Result: age between 18 and 35
```

---

### PHASE 2: Check for Unsupported Terms

**Purpose:** Detect when user asks for data we don't have.

**Dictionary of unsupported medical terms:**

```python
COMMON_MEDICAL_TERMS = {
    "wbc": "white blood cell count",
    "white blood cell": "white blood cell count",
    "platelet": "platelet count",
    "hemoglobin": "hemoglobin level",
    "blast": "blast percentage",
    ...
}
```

**Detection logic:**

```python
lowered = user_query.lower()  # "young patients with high wbc count"
detected_terms = []

for term, description in COMMON_MEDICAL_TERMS.items():
    if term in lowered:  # Is "wbc" in the query?
        detected_terms.append(description)

# detected_terms = ["white blood cell count"]
```

**If unsupported terms found:**

```python
return {
    "has_warnings": True,
    "warnings": [
        "❌ Cannot search by: white blood cell count",
        "This database does not contain individual lab values.",
        "✅ Try searching by: age, gender, race, ELN2017 risk..."
    ]
}
```

**Flow diagram:**

```
User query: "patients with high WBC"
         ↓
Convert to lowercase: "patients with high wbc"
         ↓
Check each medical term:
  "wbc" in query? ✅ YES!
         ↓
Add to detected_terms: ["white blood cell count"]
         ↓
detected_terms is not empty?
         ↓
Return warning message
         ↓
Backend returns 400 error
         ↓
Frontend shows amber warning box
```

---

### PHASE 3: Check for Ambiguous Terms

**Purpose:** Detect words that could mean different things.

**Age ambiguity dictionary:**

```python
AMBIGUOUS_AGE_TERMS = {
    "elderly": {
        "column": "age_at_diagnosis",
        "question": "What minimum age do you mean by 'elderly'?",
        "options": [60, 65, 70]
    },
    "young": {
        "column": "age_at_diagnosis",
        "question": "What age range do you mean by 'young'?",
        "options": ["0-18", "18-35", "under 40"]
    },
    ...
}
```

**Visual example:**

```
User query: "elderly patients"
         ↓
         ?
    What does "elderly" mean?
         ↓
    ┌─────┬─────┬─────┐
    │ 60? │ 65? │ 70? │
    └─────┴─────┴─────┘
         ↓
    ASK USER!
```

**Detection logic:**

```python
lowered = user_query.lower()  # "elderly patients with high risk"
questions = []
fields = []
requires_clarification = False

# Check each ambiguous term
for term, config in AMBIGUOUS_AGE_TERMS.items():
    if term in lowered:  # Is "elderly" in query?
        requires_clarification = True
        questions.append("You said 'elderly'. What minimum age?")
        fields.append({
            "column": "age_at_diagnosis",
            "question": "What minimum age?",
            "suggested_options": [60, 65, 70]
        })

# Also check disease terms
for term, config in AMBIGUOUS_DISEASE_TERMS.items():
    if term in lowered:  # Is "high risk" in query?
        requires_clarification = True
        questions.append("You said 'high risk'. Which category?")
        fields.append({
            "column": "eln2017_criteria",
            "question": "Which risk category?",
            "suggested_options": ["Adverse", "IntermediateOrAdverse"]
        })
```

**Multiple ambiguities in ONE query:**

```
Query: "elderly patients with high risk"
         ↓
    Found 2 ambiguous terms:
         ↓
┌─────────────────────────────────────────┐
│ Ambiguity 1: "elderly"                  │
│ Question: What age?                     │
│ Options: [60] [65] [70]                 │
└─────────────────────────────────────────┘
┌─────────────────────────────────────────┐
│ Ambiguity 2: "high risk"                │
│ Question: Which risk category?          │
│ Options: [Adverse] [IntermediateOrAdverse]│
└─────────────────────────────────────────┘
         ↓
    BOTH shown in ONE dialog!
         ↓
User sees popup with 2 questions
```

**If clarification needed:**

```python
return {
    "requires_clarification": True,
    "clarification_questions": [
        "You said 'elderly'. What minimum age?",
        "You said 'high risk'. Which risk category?"
    ],
    "clarification_fields": [
        {column: "age_at_diagnosis", options: [60, 65, 70]},
        {column: "eln2017_criteria", options: ["Adverse", "..."]}
    ]
}
```

---

### PHASE 4: Parse Explicit Filters

**Purpose:** Extract clear, unambiguous filters from the query.

**This only runs if:**
- ✅ No warnings
- ✅ No clarifications needed

**Examples of explicit filters:**

#### 1. Gender Detection

```python
lowered = "female patients with aml"

if "female" in lowered:
    conditions.append({
        "table": "patient",
        "column": "gender",
        "operator": "=",
        "value": "Female"
    })

# Result: WHERE gender = 'Female'
```

#### 2. Explicit Age with Numbers

```python
lowered = "patients over 70 years old"

# Look for pattern: "over [number]"
match = re.search(r'over\s+(\d{1,3})', lowered)
if match:
    age = int(match.group(1))  # 70
    conditions.append({
        "column": "age_at_diagnosis",
        "operator": ">",
        "value": age
    })

# Result: WHERE age > 70
```

**Visual pattern matching:**

```
Text: "patients over 70 years old"
               ↓
Regex: r'over\s+(\d{1,3})'
       "over" + space + digits
               ↓
Match found: "over 70"
               ↓
Extract number: 70
               ↓
Create filter: age > 70
```

#### 3. Age Range

```python
lowered = "patients between 40 and 60"

match = re.search(r'between\s+(\d{1,3})\s+and\s+(\d{1,3})', lowered)
if match:
    min_age = int(match.group(1))  # 40
    max_age = int(match.group(2))  # 60
    
    # Create TWO conditions
    conditions.append({"operator": ">=", "value": 40})
    conditions.append({"operator": "<=", "value": 60})

# Result: WHERE age >= 40 AND age <= 60
```

#### 4. Risk Categories

```python
lowered = "patients with favorable risk"

if "favorable" in lowered:
    conditions.append({
        "table": "sample",
        "column": "eln2017_criteria",
        "operator": "CONTAINS",
        "value": "Favorable"
    })

# Result: WHERE eln2017_criteria LIKE '%Favorable%'
```

#### 5. Molecular Markers

```python
lowered = "patients with npm1 mutation"

if "npm1" in lowered:
    conditions.append({
        "table": "sample",
        "column": "specific_dx_at_inclusion",
        "operator": "CONTAINS",
        "value": "NPM1"
    })

# Result: WHERE specific_dx LIKE '%NPM1%'
```

#### 6. Diagnosis

```python
lowered = "patients with aml"

if "aml" in lowered:
    conditions.append({
        "table": "sample",
        "column": "specific_dx_at_inclusion",
        "operator": "CONTAINS",
        "value": "AML"
    })
```

---

### Complete Example: "elderly patients with high risk"

**Round 1: Initial Query**

```
Input: "elderly patients with high risk"
         ↓
PHASE 1: No clarifications yet → Skip
         ↓
PHASE 2: Check unsupported terms
  "elderly" in medical terms? ❌ No
  "high risk" in medical terms? ❌ No
  → Continue
         ↓
PHASE 3: Check ambiguous terms
  "elderly" found! ✅
    → Add question about age
  "high risk" found! ✅
    → Add question about risk
  → requires_clarification = True
         ↓
PHASE 4: Skip (clarification needed)
         ↓
Return: {
  requires_clarification: true,
  clarification_questions: [
    "What minimum age for 'elderly'?",
    "Which risk category for 'high risk'?"
  ],
  clarification_fields: [...]
}
```

**Round 2: With Clarifications**

```
Input: "elderly patients with high risk"
Clarifications: [
  {column: "age_at_diagnosis", value: "65"},
  {column: "eln2017_criteria", value: "Adverse"}
]
         ↓
PHASE 1: Process clarifications
  age_at_diagnosis: "65"
    → Add: age >= 65
  eln2017_criteria: "Adverse"
    → Add: eln2017 = 'Adverse'
  → conditions = [age>=65, eln2017='Adverse']
  → Mark columns as clarified
         ↓
PHASE 2: Check unsupported terms
  → None found
         ↓
PHASE 3: Check ambiguous terms
  "elderly" found BUT already clarified → Skip
  "high risk" found BUT already clarified → Skip
  → requires_clarification = False
         ↓
PHASE 4: Parse explicit filters
  No other filters to add
         ↓
Return: {
  requires_clarification: false,
  conditions: [
    {table: "patient", column: "age_at_diagnosis", operator: ">=", value: 65},
    {table: "sample", column: "eln2017_criteria", operator: "=", value: "Adverse"}
  ],
  logical_operator: "AND"
}
```

### Decision Tree:

```
                    User Query
                        │
                        ▼
              ┌─────────────────────┐
              │ Has clarifications? │
              └─────────────────────┘
                   ↙         ↘
                 Yes          No
                  │            │
                  ▼            ▼
          Process them    Check unsupported
              │                  │
              ▼                  ▼
      Check ambiguous      Has unsupported?
      BUT skip if              │
      already clarified     Yes│  │No
              │                │  │
              ▼                ▼  ▼
      Still ambiguous?    Return Check
              │           warning ambiguous
            Yes│  │No             │
              │  │             Yes│  │No
              ▼  ▼                │  │
        Return Ask    Parse      ▼  ▼
        clarification explicit Return Parse
        request       filters   clarif explicit
                         │      request filters
                         ▼               │
                    Return ready         ▼
                    filters         Return ready
                                    filters
```

---

#### Two Processing Modes:

1. **GEMINI Mode**: Uses Google's AI (gemini-2.5-flash) with function calling
2. **MOCK Mode**: Pattern matching fallback (no API key needed)

#### Main Function: `get_filters_from_llm(user_query, schema_metadata, conversation_state)`

**PHASE 1: Process Clarifications** (if any exist)

```python
clarifications = conversation_state.get("clarifications", [])
clarified_columns = set()
conditions = []
logical_operator = "AND"

# Loop through clarifications from previous dialog
for item in clarifications:
    col = item.get("column")
    val = item.get("value")
    
    # Special handling for age ranges
    if col == "age_at_diagnosis":
        if val == "18+":
            # age >= 18
            conditions.append({
                "table": "patient",
                "column": "age_at_diagnosis",
                "operator": ">=",
                "value": 18,
                "value_type": "number"
            })
        elif val == "21+":
            # age >= 21
            conditions.append({...})
        elif "-" in val:  # e.g., "18-35", "40-60"
            parts = val.split("-")
            min_age = int(parts[0])  # 18
            max_age = int(parts[1])  # 35
            # age >= 18 AND age <= 35
            conditions.append({"operator": ">=", "value": min_age, ...})
            conditions.append({"operator": "<=", "value": max_age, ...})
        else:
            # Single value like "65"
            conditions.append({"operator": ">=", "value": 65, ...})
    else:
        # Non-age clarifications (e.g., risk category)
        conditions.append({
            "table": item.get("table", "patient"),
            "column": col,
            "operator": "=",
            "value": val,
            "value_type": "string"
        })
    
    clarified_columns.add(col)
```

**PHASE 2: Check for Unsupported Terms**

```python
lowered = user_query.lower()

COMMON_MEDICAL_TERMS = {
    "wbc": "white blood cell count",
    "white blood cell": "white blood cell count",
    "platelet": "platelet count",
    "hemoglobin": "hemoglobin level",
    "blast": "blast percentage",
    ...
}

detected_terms = []
for term, description in COMMON_MEDICAL_TERMS.items():
    if term in lowered:
        detected_terms.append(description)

if detected_terms:
    return {
        "has_warnings": True,
        "warnings": [
            f"❌ Cannot search by: {', '.join(detected_terms)}",
            "This database does not contain individual lab values.",
            "✅ Try searching by: age, gender, race, ..."
        ],
        ...
    }
```

**PHASE 3: Check for Ambiguous Terms**

```python
AMBIGUOUS_AGE_TERMS = {
    "elderly": {
        "column": "age_at_diagnosis",
        "question": "What minimum age do you mean by 'elderly'?",
        "options": [60, 65, 70]
    },
    "young": {
        "column": "age_at_diagnosis",
        "question": "What age range do you mean by 'young'?",
        "options": ["0-18", "18-35", "under 40"]
    },
    ...
}

AMBIGUOUS_DISEASE_TERMS = {
    "high risk": {
        "column": "eln2017_criteria",
        "question": "Which risk category for 'high risk'?",
        "options": ["Adverse", "IntermediateOrAdverse"]
    },
    ...
}

questions = []
fields = []
requires_clarification = False

# Check for ambiguous age terms
for term, config in AMBIGUOUS_AGE_TERMS.items():
    if term in lowered and config["column"] not in clarified_columns:
        requires_clarification = True
        questions.append(f"You said '{term}'. {config['question']}")
        fields.append({
            "column": config["column"],
            "table": "patient",
            "question": config["question"],
            "suggested_options": config["options"]
        })
        clarified_columns.add(config["column"])

# Check for ambiguous disease terms
for term, config in AMBIGUOUS_DISEASE_TERMS.items():
    if term in lowered and config["column"] not in clarified_columns:
        requires_clarification = True
        questions.append(f"You said '{term}'. {config['question']}")
        fields.append({
            "column": config["column"],
            "table": "sample",
            "question": config["question"],
            "suggested_options": config["options"]
        })

if requires_clarification:
    return {
        "requires_clarification": True,
        "clarification_questions": questions,
        "clarification_fields": fields,
        "conditions": conditions,
        "logical_operator": "AND"
    }
```

**PHASE 4: Parse Explicit Filters** (if no clarification needed)

```python
# Gender
if "female" in lowered:
    conditions.append({
        "table": "patient",
        "column": "gender",
        "operator": "=",
        "value": "Female",
        "value_type": "string"
    })

# Explicit age ranges
between_match = re.search(r'between\s+(\d{1,3})\s+and\s+(\d{1,3})', lowered)
if between_match:
    min_age = int(between_match.group(1))
    max_age = int(between_match.group(2))
    conditions.append({"operator": ">=", "value": min_age, ...})
    conditions.append({"operator": "<=", "value": max_age, ...})

# "over 70", "above 65"
if "above" in lowered or "over" in lowered:
    age_match = re.search(r'(?:above|over)\s+(\d{1,3})', lowered)
    if age_match:
        conditions.append({"operator": ">", "value": int(age_match.group(1)), ...})

# Risk categories
if "favorable" in lowered:
    conditions.append({
        "table": "sample",
        "column": "eln2017_criteria",
        "operator": "CONTAINS",
        "value": "Favorable",
        "value_type": "string"
    })

if "adverse" in lowered:
    conditions.append({
        "table": "sample",
        "column": "eln2017_criteria",
        "operator": "CONTAINS",
        "value": "Adverse",
        "value_type": "string"
    })

# Molecular markers
if "npm1" in lowered:
    conditions.append({
        "table": "sample",
        "column": "specific_dx_at_inclusion",
        "operator": "CONTAINS",
        "value": "NPM1",
        "value_type": "string"
    })

# Diagnosis
if "aml" in lowered or "leukemia" in lowered:
    conditions.append({
        "table": "sample",
        "column": "specific_dx_at_inclusion",
        "operator": "CONTAINS",
        "value": "AML",
        "value_type": "string"
    })

return {
    "requires_clarification": False,
    "conditions": conditions,
    "logical_operator": "AND"
}
```

**Complete Example Flow:**

Query: `"elderly patients with high risk"`

1st Call:
- Detects "elderly" → ambiguous
- Detects "high risk" → ambiguous
- Returns: requires_clarification=True with 2 questions

User answers:
- elderly → 65
- high risk → Adverse

2nd Call (with clarifications):
- Processes clarifications:
  - age_at_diagnosis >= 65
  - eln2017_criteria CONTAINS Adverse
- No more ambiguity
- Returns conditions ready for SQL

---

## 6. Query Builder & SQL Generation

### 📁 File: `backend/query_builder.py`

#### Constants:

```python
ALLOWED_OPS = {
    "number": {">", ">=", "<", "<=", "=", "BETWEEN", "IN"},
    "string": {"=", "!=", "CONTAINS", "STARTS_WITH", "ENDS_WITH", "IN"},
    "date": {">", ">=", "<", "<=", "BETWEEN"},
    "boolean": {"="}
}

TABLE_ALIASES = {"patient": "p", "sample": "s"}
```

#### `get_column_type(schema_metadata, table, column)`
```python
Purpose: Look up the data type of a column

Input: ("patient", "age_at_diagnosis")
Process:
1. Check if table exists in schema
2. Loop through columns in that table
3. Find matching column name
4. Return its type

Output: "number"

Raises: InvalidCondition if table or column doesn't exist
```

#### `validate_operator(col_type, operator)`
```python
Purpose: Ensure operator is valid for column type

Examples:
- ("number", ">") ✅ Valid
- ("string", ">") ❌ Invalid → raises InvalidCondition
- ("string", "CONTAINS") ✅ Valid
```

#### `build_snippet(table, column, operator, value)`
```python
Purpose: Convert one filter condition into SQL snippet

Examples:

1. Simple comparison:
   Input: ("patient", "age_at_diagnosis", ">=", 65)
   Output: ("p.\"age_at_diagnosis\" >= ?", [65])

2. BETWEEN:
   Input: ("patient", "age_at_diagnosis", "BETWEEN", [40, 60])
   Output: ("p.\"age_at_diagnosis\" BETWEEN ? AND ?", [40, 60])

3. IN:
   Input: ("sample", "eln2017_criteria", "IN", ["Favorable", "Intermediate"])
   Output: ("s.\"eln2017_criteria\" IN (?, ?)", ["Favorable", "Intermediate"])

4. CONTAINS (becomes LIKE):
   Input: ("sample", "specific_dx_at_inclusion", "CONTAINS", "AML")
   Output: ("s.\"specific_dx_at_inclusion\" LIKE ?", ["%AML%"])

5. STARTS_WITH:
   Input: ("patient", "cohort", "STARTS_WITH", "Wave")
   Output: ("p.\"cohort\" LIKE ?", ["Wave%"])

Returns: (sql_fragment, params_list)
```

#### Main Function: `build_join_sql(filters_payload, page, page_size, schema_metadata)`

**Input Structure:**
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

**Processing Steps:**

```python
# STEP 1: Extract conditions
conditions = filters_payload.get("conditions", [])
logical_operator = filters_payload.get("logical_operator", "AND")

snippets = []
params = []

# STEP 2: Build SQL snippets for each condition
for cond in conditions:
    table = cond.get("table")           # "patient"
    column = cond.get("column")         # "age_at_diagnosis"
    operator = cond.get("operator")     # ">="
    value = cond.get("value")           # 65
    
    # Validate column exists and get its type
    col_type = get_column_type(schema_metadata, table, column)
    # Returns: "number"
    
    # Validate operator is allowed for this type
    validate_operator(col_type, operator)
    # ">=" is valid for "number" ✅
    
    # Build SQL snippet
    snippet, snippet_params = build_snippet(table, column, operator, value)
    # Returns: ("p.\"age_at_diagnosis\" >= ?", [65])
    
    snippets.append(snippet)
    params.extend(snippet_params)

# After loop:
# snippets = [
#   "p.\"age_at_diagnosis\" >= ?",
#   "s.\"eln2017_criteria\" LIKE ?"
# ]
# params = [65, "%Adverse%"]

# STEP 3: Build WHERE clause
where_clause = ""
if snippets:
    joiner = f" {logical_operator} "  # " AND "
    where_clause = "WHERE " + joiner.join(snippets)
    # "WHERE p.\"age_at_diagnosis\" >= ? AND s.\"eln2017_criteria\" LIKE ?"

# STEP 4: Build main SELECT query
base_select = (
    "SELECT p.*, s.*, 1.0 as match_confidence "
    "FROM patient p JOIN sample s ON p.patient_id = s.patient_id "
)

sql = base_select + where_clause + " ORDER BY match_confidence DESC LIMIT ? OFFSET ?"

# STEP 5: Add pagination parameters
offset = max(page - 1, 0) * page_size  # (1-1) * 20 = 0
params_with_pagination = params + [page_size, offset]
# [65, "%Adverse%", 20, 0]

# STEP 6: Build COUNT query
count_sql = (
    "SELECT COUNT(DISTINCT p.patient_id) "
    "FROM patient p JOIN sample s ON p.patient_id = s.patient_id "
)
if where_clause:
    count_sql += where_clause
count_params = params.copy()  # [65, "%Adverse%"]

# STEP 7: Return both queries
return {
    "sql": sql,
    "params": params_with_pagination,
    "count_sql": count_sql,
    "count_params": count_params
}
```

**Final SQL Output:**
```sql
-- Main query
SELECT p.*, s.*, 1.0 as match_confidence 
FROM patient p 
JOIN sample s ON p.patient_id = s.patient_id 
WHERE p."age_at_diagnosis" >= ? AND s."eln2017_criteria" LIKE ? 
ORDER BY match_confidence DESC 
LIMIT ? OFFSET ?
-- params: [65, "%Adverse%", 20, 0]

-- Count query
SELECT COUNT(DISTINCT p.patient_id) 
FROM patient p 
JOIN sample s ON p.patient_id = s.patient_id 
WHERE p."age_at_diagnosis" >= ? AND s."eln2017_criteria" LIKE ?
-- params: [65, "%Adverse%"]
```

---

## 7. Frontend Architecture

### Entry Point: `frontend/src/main.jsx`
```jsx
ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
```

### Root Component: `frontend/src/App.jsx`
```jsx
export default function App() {
  return (
    <div className="min-h-screen bg-slate-50">
      <CohortBuilderPage />
    </div>
  );
}
```

### API Client: `frontend/src/api/cohortApi.js`
```javascript
const API_BASE = "http://localhost:5003/api";

export async function fetchCohort(payload) {
  const { data } = await axios.post("/cohort", payload);
  return data;
}
```

### Main Page: `frontend/src/pages/CohortBuilderPage.jsx`

**State Management:**
```jsx
const [query, setQuery] = useState("");                    // User's text input
const [loading, setLoading] = useState(false);             // Show spinner
const [error, setError] = useState("");                    // Error message
const [result, setResult] = useState(null);                // API response with patients
const [clarificationPrompt, setClarificationPrompt] = useState(null);  // Dialog data
const [clarifications, setClarifications] = useState([]);  // User's answers
const [page, setPage] = useState(1);                       // Current page
const [debugInfo, setDebugInfo] = useState(null);          // Debug panel data
```

**Main Submit Handler:**
```jsx
async function handleSubmitQuery(opts = {}) {
  // Build payload
  const payload = {
    query,                    // "elderly patients with AML"
    page: opts.page || 1,
    pageSize: 20,
    clarifications: opts.clarifications !== undefined 
      ? opts.clarifications 
      : clarifications
  };
  
  setLoading(true);
  setError("");
  
  try {
    // Call backend API
    const data = await fetchCohort(payload);
    setDebugInfo(data.debug || null);
    
    // Check for warnings (unsupported terms)
    if (data.has_warnings && data.warnings) {
      const warningMsg = data.warnings.join(" ");
      setError(warningMsg);
      setResult(null);
      return;  // Stop here, show error
    }
    
    // Check if clarification needed
    if (data.requires_clarification) {
      setClarificationPrompt({
        questions: data.clarification_questions,
        fields: data.clarification_fields
      });
      setResult(null);
      // Dialog will appear automatically via {clarificationPrompt && ...}
    } else {
      // Success! Show results
      setResult(data);
      setClarificationPrompt(null);
      setPage(payload.page);
    }
  } catch (err) {
    setError(err?.response?.data?.error || err.message);
    setDebugInfo(err?.response?.data?.debug || null);
  } finally {
    setLoading(false);
  }
}
```

**Clarification Dialog Handler:**
```jsx
function handleClarificationSubmit(answers) {
  // answers = [
  //   {column: "age_at_diagnosis", value: "65"},
  //   {column: "eln2017_criteria", value: "Adverse"}
  // ]
  
  setClarifications(answers);
  setClarificationPrompt(null);
  
  // Re-submit query with answers
  handleSubmitQuery({ clarifications: answers, page: 1 });
}
```

**Component Structure:**
```jsx
return (
  <div>
    {/* Header */}
    <header>
      <h1>Cohort Builder</h1>
    </header>
    
    {/* Search Bar */}
    <SearchBar 
      query={query}
      onChange={setQuery}
      onSubmit={handleSubmitQuery}
      loading={loading}
    />
    
    {/* Error Display */}
    {error && (
      <div className="bg-gradient-to-r from-amber-50 to-orange-50">
        <h3>Unable to Process Query</h3>
        {error.split('\n').map(line => (
          <p key={idx} className={
            line.includes('❌') ? 'red-box' :
            line.includes('✅') ? 'green-box' :
            'amber-text'
          }>
            {line}
          </p>
        ))}
      </div>
    )}
    
    {/* Results */}
    {result && (
      <div>
        <FilterChips filters={result.filters} />
        <CohortSummary total={result.total_patients} />
        <PatientsTable patients={result.patients} />
        <StatsCharts data={chartData} />
      </div>
    )}
    
    {/* Clarification Dialog */}
    {clarificationPrompt && (
      <ClarificationDialog
        questions={clarificationPrompt.questions}
        fields={clarificationPrompt.fields}
        onSubmit={handleClarificationSubmit}
        onCancel={() => setClarificationPrompt(null)}
      />
    )}
  </div>
);
```

### Clarification Dialog: `frontend/src/components/ClarificationDialog.jsx`

```jsx
function ClarificationDialog({ questions, fields, onSubmit, onCancel }) {
  // State: track which option is selected for each question
  const [selectedOptions, setSelectedOptions] = useState({});
  // { "age_at_diagnosis": "65", "eln2017_criteria": "Adverse" }
  
  function handleOptionClick(column, value) {
    setSelectedOptions(prev => ({
      ...prev,
      [column]: value
    }));
  }
  
  function handleSubmit() {
    // Convert to array format expected by backend
    const answers = fields.map(field => ({
      column: field.column,
      value: selectedOptions[field.column],
      table: field.table,
      operator: field.column === "age_at_diagnosis" ? ">=" : "="
    }));
    
    onSubmit(answers);
  }
  
  return (
    <div className="modal-overlay">
      <div className="modal-card">
        <h2>We need some clarification</h2>
        
        {fields.map((field, idx) => (
          <div key={idx} className="question-card">
            <p>{field.question}</p>
            
            <div className="options-row">
              {field.suggested_options.map(option => (
                <button
                  key={option}
                  onClick={() => handleOptionClick(field.column, option)}
                  className={selectedOptions[field.column] === option 
                    ? 'bg-green-500 text-white' 
                    : 'bg-white border-gray-300'
                  }
                >
                  {option}
                  {selectedOptions[field.column] === option && (
                    <span> ✓ Selected</span>
                  )}
                </button>
              ))}
            </div>
          </div>
        ))}
        
        <div className="button-row">
          <button onClick={onCancel}>Cancel</button>
          <button onClick={handleSubmit}>Submit Answers</button>
        </div>
      </div>
    </div>
  );
}
```

---

## 8. Complete Request Flow

### Scenario: User types "elderly patients with high risk"

```
┌──────────────────────────────────────────────────────────┐
│ ROUND 1: Initial Query                                   │
└──────────────────────────────────────────────────────────┘

[USER] Types: "elderly patients with high risk"
   ↓
[FRONTEND] CohortBuilderPage.handleSubmitQuery()
   ↓
[FRONTEND] fetchCohort({query: "elderly patients with high risk", clarifications: []})
   ↓
[HTTP] POST http://localhost:5003/api/cohort
   ↓
[BACKEND] app.py: cohort() function
   ↓
   1. Parse request: query="elderly patients with high risk", clarifications=[]
   2. Load schema_metadata
   3. Call get_filters_from_llm(query, schema, {clarifications: []})
   ↓
[BACKEND] llm.py: get_filters_from_llm()
   ↓
   Phase 1: Process clarifications → none yet
   Phase 2: Check unsupported terms → none found
   Phase 3: Check ambiguous terms:
     - Found "elderly" → AMBIGUOUS!
     - Found "high risk" → AMBIGUOUS!
   ↓
   Return: {
     requires_clarification: true,
     clarification_questions: [
       "You said 'elderly'. What minimum age?",
       "You said 'high risk'. Which risk category?"
     ],
     clarification_fields: [
       {column: "age_at_diagnosis", options: [60, 65, 70]},
       {column: "eln2017_criteria", options: ["Adverse", "IntermediateOrAdverse"]}
     ]
   }
   ↓
[BACKEND] app.py: Detects requires_clarification=true
   ↓
   Return JSON response: {requires_clarification: true, ...}
   ↓
[HTTP] Response 200 OK with clarification data
   ↓
[FRONTEND] handleSubmitQuery() receives data
   ↓
   Detects data.requires_clarification === true
   ↓
   setClarificationPrompt({
     questions: [...],
     fields: [...]
   })
   ↓
[FRONTEND] Re-render → ClarificationDialog appears
   ↓
[USER] Sees modal dialog with 2 questions
   ↓
[USER] Selects:
   - Question 1: "65"
   - Question 2: "Adverse"
   ↓
[USER] Clicks "Submit Answers"
   ↓
[FRONTEND] ClarificationDialog.handleSubmit()
   ↓
   answers = [
     {column: "age_at_diagnosis", value: "65", table: "patient"},
     {column: "eln2017_criteria", value: "Adverse", table: "sample"}
   ]
   ↓
   onSubmit(answers) → calls parent's handleClarificationSubmit()
   ↓
[FRONTEND] CohortBuilderPage.handleClarificationSubmit(answers)
   ↓
   setClarifications(answers)
   setClarificationPrompt(null)  ← Close dialog
   handleSubmitQuery({clarifications: answers, page: 1})  ← Re-submit!

┌──────────────────────────────────────────────────────────┐
│ ROUND 2: Query with Clarifications                       │
└──────────────────────────────────────────────────────────┘

[FRONTEND] fetchCohort({
   query: "elderly patients with high risk",
   clarifications: [
     {column: "age_at_diagnosis", value: "65"},
     {column: "eln2017_criteria", value: "Adverse"}
   ]
})
   ↓
[HTTP] POST http://localhost:5003/api/cohort
   ↓
[BACKEND] app.py: cohort() function
   ↓
   1. Parse request: clarifications = [{...}, {...}]
   2. Load schema_metadata
   3. Call get_filters_from_llm(query, schema, {clarifications: [...]})
   ↓
[BACKEND] llm.py: get_filters_from_llm()
   ↓
   Phase 1: Process clarifications:
     - age_at_diagnosis: value="65"
       → Add condition: {column: "age_at_diagnosis", operator: ">=", value: 65}
     - eln2017_criteria: value="Adverse"
       → Add condition: {column: "eln2017_criteria", operator: "=", value: "Adverse"}
     - Mark both columns as clarified
   
   Phase 2: Check unsupported terms → none
   
   Phase 3: Check ambiguous terms:
     - "elderly" found BUT age_at_diagnosis already clarified → SKIP
     - "high risk" found BUT eln2017_criteria already clarified → SKIP
   
   Phase 4: Parse explicit filters → none needed
   ↓
   Return: {
     requires_clarification: false,
     conditions: [
       {table: "patient", column: "age_at_diagnosis", operator: ">=", value: 65},
       {table: "sample", column: "eln2017_criteria", operator: "=", value: "Adverse"}
     ],
     logical_operator: "AND"
   }
   ↓
[BACKEND] app.py: filters = {...} (from above)
   ↓
   Apply clarifications (already applied in llm.py)
   ↓
   Check has_warnings → false
   Check requires_clarification → false
   ↓
   Call build_join_sql(filters, page=1, page_size=20, schema_metadata)
   ↓
[BACKEND] query_builder.py: build_join_sql()
   ↓
   For each condition:
     1. {table: "patient", column: "age_at_diagnosis", operator: ">=", value: 65}
        - get_column_type("patient", "age_at_diagnosis") → "number"
        - validate_operator("number", ">=") → ✅ valid
        - build_snippet(...) → ("p.\"age_at_diagnosis\" >= ?", [65])
     
     2. {table: "sample", column: "eln2017_criteria", operator: "=", value: "Adverse"}
        - get_column_type("sample", "eln2017_criteria") → "string"
        - validate_operator("string", "=") → ✅ valid
        - build_snippet(...) → ("s.\"eln2017_criteria\" = ?", ["Adverse"])
   
   Build WHERE clause:
     "WHERE p.\"age_at_diagnosis\" >= ? AND s.\"eln2017_criteria\" = ?"
   
   Build main query:
     "SELECT p.*, s.*, 1.0 as match_confidence 
      FROM patient p JOIN sample s ON p.patient_id = s.patient_id 
      WHERE p.\"age_at_diagnosis\" >= ? AND s.\"eln2017_criteria\" = ? 
      ORDER BY match_confidence DESC LIMIT ? OFFSET ?"
   
   Build count query:
     "SELECT COUNT(DISTINCT p.patient_id) 
      FROM patient p JOIN sample s ON p.patient_id = s.patient_id 
      WHERE p.\"age_at_diagnosis\" >= ? AND s.\"eln2017_criteria\" = ?"
   ↓
   Return: {
     sql: "SELECT...",
     params: [65, "Adverse", 20, 0],
     count_sql: "SELECT COUNT...",
     count_params: [65, "Adverse"]
   }
   ↓
[BACKEND] app.py: Execute queries
   ↓
   total_patients = fetch_scalar(count_sql, count_params)
   ↓
[BACKEND] db.py: fetch_scalar()
   ↓
   conn = get_connection()  → Connect to cohort.db
   Execute: "SELECT COUNT(DISTINCT p.patient_id) ... WHERE p.age >= ? AND s.eln2017 = ?"
   Params: [65, "Adverse"]
   ↓
[DATABASE] SQLite executes query
   ↓
   Returns: 87
   ↓
[BACKEND] app.py: total_patients = 87
   ↓
   rows = fetch_all(sql, params)
   ↓
[BACKEND] db.py: fetch_all()
   ↓
   Execute: "SELECT p.*, s.*, 1.0 ... LIMIT 20 OFFSET 0"
   Params: [65, "Adverse", 20, 0]
   ↓
[DATABASE] Returns 20 patient records:
   [
     {patient_id: 2558, age_at_diagnosis: 75, gender: "Male", eln2017_criteria: "Adverse", ...},
     {patient_id: 2347, age_at_diagnosis: 68, gender: "Female", ...},
     ...18 more...
   ]
   ↓
[BACKEND] app.py: Build summary
   ↓
   summary = build_summary(rows, schema_metadata)
   ↓
   Extract ages: [75, 68, 71, 69, ...]
   Calculate: min=65, max=89, avg=74.2
   Count genders: {Male: 12, Female: 8}
   ↓
   summary = {
     age_min: 65,
     age_max: 89,
     age_avg: 74.2,
     gender_counts: {Male: 12, Female: 8}
   }
   ↓
[BACKEND] app.py: Build response
   ↓
   return jsonify({
     requires_clarification: false,
     filters: [{...}, {...}],
     logical_operator: "AND",
     sql: "SELECT...",
     total_patients: 87,
     page: 1,
     pageSize: 20,
     total_pages: 5,
     summary: {...},
     patients: [{...}, {...}, ...],  ← 20 records
     debug: {...}
   })
   ↓
[HTTP] Response 200 OK with full results
   ↓
[FRONTEND] handleSubmitQuery() receives data
   ↓
   data.requires_clarification === false
   ↓
   setResult(data)
   setClarificationPrompt(null)
   setPage(1)
   ↓
[FRONTEND] Re-render with results
   ↓
   Renders:
     - FilterChips: Shows "age_at_diagnosis >= 65 AND eln2017_criteria = Adverse"
     - CohortSummary: Shows "87 Total patients, Age 65-89 (avg 74.2), Male: 12, Female: 8"
     - PatientsTable: Shows 20 patient rows
     - StatsCharts: Bar chart (age distribution) + Donut chart (gender split)
   ↓
[USER] Sees results!
```

---

## 9. State Management & Data Flow

### Frontend State Lifecycle:

```
INITIAL STATE
├─ query: ""
├─ loading: false
├─ error: ""
├─ result: null
├─ clarificationPrompt: null
├─ clarifications: []
└─ page: 1

USER TYPES QUERY
├─ query: "elderly patients with high risk"
└─ (other states unchanged)

USER CLICKS "RUN"
├─ loading: true  ← Show spinner
├─ error: ""      ← Clear previous errors
└─ (API call starts)

RESPONSE 1: Needs Clarification
├─ loading: false
├─ clarificationPrompt: {questions: [...], fields: [...]}  ← Dialog opens
├─ result: null  ← No results yet
└─ (User sees modal)

USER SELECTS OPTIONS & SUBMITS
├─ clarifications: [{column: "age", value: "65"}, ...]  ← Stored
├─ clarificationPrompt: null  ← Dialog closes
├─ loading: true  ← Spinner again
└─ (API call #2 starts)

RESPONSE 2: Success
├─ loading: false
├─ result: {total_patients: 87, patients: [...], ...}  ← Results rendered
├─ clarificationPrompt: null
├─ page: 1
└─ (User sees table, charts, summary)

USER CLICKS "NEXT PAGE"
├─ page: 2
├─ loading: true
└─ (API call #3 with page=2)

RESPONSE 3: Page 2 Results
├─ loading: false
├─ result: {total_patients: 87, patients: [...20 more...], ...}
├─ page: 2
└─ (Table updates with new patients)
```

### Backend Data Flow:

```
REQUEST
   ↓
PARSE PAYLOAD
   ↓
LOAD SCHEMA ← schema_metadata.json
   ↓
LLM PROCESSING
├─ Process clarifications
├─ Check unsupported terms
├─ Check ambiguous terms
└─ Parse explicit filters
   ↓
DECISION POINT
├─ Has warnings? → Return error 400
├─ Needs clarification? → Return {requires_clarification: true}
└─ Ready? → Continue
   ↓
BUILD SQL
├─ Validate columns/operators
├─ Generate WHERE clauses
└─ Add pagination
   ↓
EXECUTE QUERIES
├─ Count query → total_patients
└─ Data query → rows[]
   ↓
BUILD SUMMARY
├─ Calculate age stats
└─ Count gender distribution
   ↓
RETURN RESULTS
└─ JSON response with all data
```

---

## Key Takeaways

### 1. **Two-Phase Query Resolution**
- First call: Detect ambiguity → Ask for clarification
- Second call: Use clarifications → Execute query

### 2. **Schema-Driven Validation**
- All columns validated against schema_metadata.json
- Operators validated based on column type
- Table joins handled automatically

### 3. **Safety Through Parameterization**
- No string concatenation in SQL
- All values passed as parameters: `sql.execute(query, [65, "Adverse"])`
- Prevents SQL injection

### 4. **Progressive Enhancement**
- MOCK mode works without API key (pattern matching)
- GEMINI mode provides smarter understanding
- Fallback ensures system always works

### 5. **Stateless Backend**
- No session storage
- All context in request payload
- Clarifications passed back and forth

### 6. **Rich Debug Information**
- Every response includes `debug` object
- Shows LLM raw output, SQL generated, params used
- Helps troubleshoot issues

---

This comprehensive breakdown shows how every piece fits together, from CSV files to rendered charts!
