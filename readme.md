# 🧬 LLM-Powered Cohort Builder

A full-stack application for building patient cohorts using natural language queries with AI-powered filter extraction and multi-turn clarification.

---

## 📋 Table of Contents

- [Overview](#overview)
- [Architecture](#architecture)
- [System Flow](#system-flow)
- [Technology Stack](#technology-stack)
- [Setup Instructions](#setup-instructions)
- [Usage Guide](#usage-guide)
- [API Documentation](#api-documentation)
- [Database Schema](#database-schema)
- [Query Examples](#query-examples)
- [Troubleshooting](#troubleshooting)

---

## 🎯 Overview

The Cohort Builder allows clinical researchers to query patient databases using natural language instead of writing SQL. The system uses Google's Gemini AI (with fallback to pattern matching) to understand queries and extract structured filters.

### Key Features

✅ **Natural Language Queries** - Type queries like "show elderly female patients with leukemia"  
✅ **Intelligent Clarification** - Single dialog handles multiple ambiguous terms simultaneously  
✅ **Smart Error Handling** - Helpful warnings for unsupported terms with actionable suggestions  
✅ **Dynamic Schema** - Automatically adapts to CSV data structure  
✅ **Complex Filtering** - Supports 10+ simultaneous filters across multiple tables  
✅ **Real-Time Results** - Instant query execution with pagination  
✅ **Enhanced UX** - Visual feedback with color-coded selections and clear guidance  
✅ **Debug Mode** - Full visibility into LLM responses and SQL generation  

---

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                         USER INTERFACE                           │
│                    (React + Tailwind CSS)                        │
└────────────────────┬────────────────────────────────────────────┘
                     │
                     │ HTTP POST /api/cohort
                     │ { query, page, clarifications }
                     ▼
┌─────────────────────────────────────────────────────────────────┐
│                      FLASK BACKEND                               │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │  app.py - Main API endpoint                              │   │
│  └────────┬─────────────────────────────────────────────────┘   │
│           │                                                      │
│           ▼                                                      │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │  llm.py - Gemini AI / Mock Filter Extraction            │   │
│  │  • Detects ambiguous terms                               │   │
│  │  • Returns structured filter conditions                  │   │
│  └────────┬─────────────────────────────────────────────────┘   │
│           │                                                      │
│           ▼                                                      │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │  query_builder.py - SQL Generation                       │   │
│  │  • Validates filters against schema                      │   │
│  │  • Builds parameterized SQL queries                      │   │
│  └────────┬─────────────────────────────────────────────────┘   │
│           │                                                      │
│           ▼                                                      │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │  db.py - Database Operations                             │   │
│  │  • Executes SQL safely                                   │   │
│  │  • Returns patient/sample data                           │   │
│  └────────┬─────────────────────────────────────────────────┘   │
└───────────┼──────────────────────────────────────────────────────┘
            │
            ▼
┌─────────────────────────────────────────────────────────────────┐
│                    SQLITE DATABASE                               │
│  ┌─────────────┐              ┌─────────────┐                   │
│  │   patient   │──────────────│   sample    │                   │
│  │  (9 cols)   │  patient_id  │  (19 cols)  │                   │
│  └─────────────┘              └─────────────┘                   │
└─────────────────────────────────────────────────────────────────┘
```

---

## 🔄 System Flow

### Flow Diagram

```
┌──────────────┐
│ User enters  │
│ query text   │
└──────┬───────┘
       │
       ▼
┌────────────────────────────────────────────┐
│ Frontend: CohortBuilderPage                │
│ • User: "show elderly patients with AML"   │
│ • POST /api/cohort                         │
└──────┬─────────────────────────────────────┘
       │
       ▼
┌────────────────────────────────────────────┐
│ Backend: app.py                            │
│ • Load schema metadata                     │
│ • Call get_filters_from_llm()              │
└──────┬─────────────────────────────────────┘
       │
       ▼
┌────────────────────────────────────────────┐
│ Backend: llm.py                            │
│ • Check for ambiguous terms                │
│ • Found "elderly" → AMBIGUOUS!             │
└──────┬─────────────────────────────────────┘
       │
       ▼
┌────────────────────────────────────────────┐
│ Response: Clarification Needed             │
│ {                                          │
│   requires_clarification: true,            │
│   questions: ["What age for 'elderly'?"],  │
│   fields: [{                               │
│     column: "age_at_diagnosis",            │
│     options: [60, 65, 70]                  │
│   }]                                       │
│ }                                          │
└──────┬─────────────────────────────────────┘
       │
       ▼
┌────────────────────────────────────────────┐
│ Frontend: ClarificationDialog              │
│ • Shows popup with options                 │
│ • User selects: 65                         │
└──────┬─────────────────────────────────────┘
       │
       ▼
┌────────────────────────────────────────────┐
│ Frontend: Re-submit query                  │
│ POST /api/cohort                           │
│ {                                          │
│   query: "show elderly patients with AML", │
│   clarifications: [                        │
│     {column: "age_at_diagnosis", value: 65}│
│   ]                                        │
│ }                                          │
└──────┬─────────────────────────────────────┘
       │
       ▼
┌────────────────────────────────────────────┐
│ Backend: llm.py (2nd pass)                 │
│ • Parse clarifications                     │
│ • age_at_diagnosis >= 65 (from value)      │
│ • dx_at_inclusion CONTAINS "AML"           │
│ • No more ambiguity → Return filters       │
└──────┬─────────────────────────────────────┘
       │
       ▼
┌────────────────────────────────────────────┐
│ Backend: query_builder.py                  │
│ • Build SQL JOIN patient + sample          │
│ • WHERE p.age >= ? AND s.dx LIKE ?         │
│ • Parameterized: [65, "%AML%"]             │
└──────┬─────────────────────────────────────┘
       │
       ▼
┌────────────────────────────────────────────┐
│ Backend: db.py                             │
│ • Execute SQL with params                  │
│ • Count total matches                      │
│ • Fetch paginated rows                     │
└──────┬─────────────────────────────────────┘
       │
       ▼
┌────────────────────────────────────────────┐
│ Response: Results                          │
│ {                                          │
│   total_patients: 87,                      │
│   patients: [...],                         │
│   summary: { age_avg: 71.2, ... },         │
│   filters: [...],                          │
│   debug: {...}                             │
│ }                                          │
└──────┬─────────────────────────────────────┘
       │
       ▼
┌────────────────────────────────────────────┐
│ Frontend: Display Results                  │
│ • FilterChips                              │
│ • CohortSummary                            │
│ • PatientsTable (sorted by confidence)     │
│ • StatsCharts (age/gender distribution)    │
└────────────────────────────────────────────┘
```

---

## 🛠️ Technology Stack

### Backend
- **Python 3.10+**
- **Flask 3.x** - Web framework
- **Flask-CORS** - Cross-origin requests
- **SQLite3** - Database
- **Google Generative AI** (Gemini 2.5-flash) - LLM function calling
- **python-dotenv** - Environment variables

### Frontend
- **React 18+** - UI framework
- **Vite** - Build tool
- **Tailwind CSS** - Styling
- **Axios** - HTTP client
- **Recharts** - Data visualization

### Data Processing
- **CSV → SQLite** - Dynamic schema inference
- **Type Detection** - Automatic number/string/boolean detection

---

## 🚀 Setup Instructions

### Prerequisites
- Python 3.10+
- Node.js 18+
- npm or yarn

### 1. Clone & Setup Database

```bash
cd /Users/tanveer/Documents/cohort

# Install backend dependencies
pip3 install -r backend/requirements.txt

# Setup database from CSV files
python3 backend/setup_db.py
```

### 2. Configure Environment

Create `backend/.env`:
```env
GEMINI_API_KEY=your_api_key_here
GEMINI_MODEL=gemini-2.5-flash
MOCK_LLM=false
DB_PATH=cohort.db
DATA_DIR=dbfiles
```

Create `frontend/.env.development`:
```env
VITE_API_BASE_URL=http://localhost:5003/api
```

### 3. Start Backend

```bash
cd backend
PORT=5003 python3 app.py
```

Backend runs on: `http://localhost:5003`

### 4. Start Frontend

```bash
cd frontend
npm install
npm run dev
```

Frontend runs on: `http://localhost:5173`

---

## 📖 Usage Guide

### Basic Query
```
show female patients with leukemia
```

### Age Range Query
```
find patients between 40 and 50 with AML
```

### Complex Query
```
white non-hispanic males aged 50-70 with NPM1-mutated AML 
at initial diagnosis with bone marrow aspirate
```

### Ambiguous Query (Triggers Clarification)
```
show elderly patients
```
System asks: *"What minimum age for 'elderly'? [60, 65, 70]"*

---

## 🔌 API Documentation

### POST `/api/cohort`

**Request:**
```json
{
  "query": "show elderly female patients with leukemia",
  "page": 1,
  "pageSize": 20,
  "clarifications": [
    {
      "column": "age_at_diagnosis",
      "value": 65,
      "table": "patient",
      "operator": ">=",
      "value_type": "number"
    }
  ]
}
```

**Response (Results):**
```json
{
  "requires_clarification": false,
  "filters": [
    {
      "table": "patient",
      "column": "age_at_diagnosis",
      "operator": ">=",
      "value": 65,
      "value_type": "number"
    },
    {
      "table": "patient",
      "column": "gender",
      "operator": "=",
      "value": "Female",
      "value_type": "string"
    }
  ],
  "total_patients": 87,
  "page": 1,
  "pageSize": 20,
  "total_pages": 5,
  "patients": [...],
  "summary": {
    "age_min": 65,
    "age_max": 94,
    "age_avg": 73.2,
    "gender_counts": {"Female": 87}
  },
  "debug": {...}
}
```

**Response (Clarification Needed):**
```json
{
  "requires_clarification": true,
  "clarification_questions": [
    "You said 'elderly'. What minimum age do you mean by 'elderly'?"
  ],
  "clarification_fields": [
    {
      "column": "age_at_diagnosis",
      "table": "patient",
      "question": "What minimum age do you mean by 'elderly'?",
      "suggested_options": [60, 65, 70]
    }
  ]
}
```

---

## 🗄️ Database Schema

### Patient Table (9 columns)
```sql
CREATE TABLE patient (
  patient_id REAL,
  centre_id REAL,
  cohort TEXT,
  gender TEXT,
  self_reported_race TEXT,
  self_reported_ethnicity TEXT,
  age_at_diagnosis REAL,
  prior_malignancy TEXT,
  publication TEXT
);
```

### Sample Table (19 columns)
```sql
CREATE TABLE sample (
  sample_id TEXT,
  patient_id REAL,
  timepoint REAL,
  is_replapse TEXT,
  is_denovo TEXT,
  is_transformed TEXT,
  specific_dx_at_acquisition_mdsmpn INTEGER,
  non_aml_mdsmpn_specific_dx_at_acquisition INTEGER,
  dx_at_inclusion TEXT,
  specific_dx_at_inclusion TEXT,
  eln2017_criteria TEXT,
  dx_at_specimen_acquisition TEXT,
  specific_dx_at_acquisition TEXT,
  age_at_specimen_acquisition REAL,
  specimen_groups TEXT,
  disease_stage_at_specimen_collection TEXT,
  specimen_type TEXT,
  rnaseq_availability TEXT,
  exomeseq_available TEXT
);
```

**Relationship:** `patient.patient_id = sample.patient_id`

---

## 💡 Query Examples

### 1. Simple Demographics
```
female patients
```

### 2. Age Range
```
patients between 30 and 70
```

### 3. Disease Filter
```
patients with AML
```

### 4. Multi-Criteria
```
black females with non-hispanic ethnicity aged above 42 
who have leukemia with bone marrow aspirate at initial diagnosis
```

### 5. With Ambiguity (Triggers Clarification)
```
young adults with high risk leukemia
```
- System asks for "young" → Options: 0-18, 18-35, under 40
- System asks for "high risk" → Options: Adverse, IntermediateOrAdverse

### 6. Ultra-Complex (10+ Filters)
```
white non-hispanic males between 50 and 70 with AML NPM1 mutation, 
bone marrow aspirate at initial diagnosis, intermediate risk, 
from initial acute leukemia diagnosis specimens
```

---

## 🔍 Ambiguous Terms Detected

The system automatically detects and asks for clarification on:

### Age Terms
- **elderly** → 60, 65, or 70?
- **young** → 0-18, 18-35, under 40?
- **middle-aged** → 40-60, 45-65, 50-70?
- **adult** → 18-65, 18+, 21+?

### Risk Terms
- **high risk** → Adverse, IntermediateOrAdverse?
- **low risk** → Favorable, FavorableOrIntermediate?

---

## 🐛 Troubleshooting

### Backend won't start
```bash
lsof -i :5003
kill -9 <PID>
PORT=5003 python3 backend/app.py
```

### Database not found
```bash
python3 backend/setup_db.py
```

### Frontend can't connect
- Check `frontend/.env.development` has correct API URL
- Verify backend is running on port 5003
- Check browser console for CORS errors

### No results returned
- Check debug panel in UI (🔍 Debug Info)
- Verify SQL query and parameters
- Check if filters match actual data values

---

## 📊 Performance

- **Query Response Time:** < 500ms
- **Database Size:** ~500KB
- **Supported Patients:** 500+ patients, 1000+ samples
- **Max Filters:** 15+ simultaneous conditions
- **Pagination:** 20 results per page

---

## 🔒 Security

✅ **Parameterized SQL** - All queries use `?` placeholders  
✅ **Input Validation** - Column/table names validated against schema  
✅ **Operator Whitelist** - Only allowed operators per data type  
✅ **No SQL from LLM** - AI only returns structured JSON  
✅ **CORS Configured** - Restricted origins  

---

## 📝 License

Educational/research purposes.

---

## 👥 Contributors

Built for clinical research cohort building internship assignment.
