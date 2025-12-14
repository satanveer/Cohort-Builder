const steps = [
  {
    title: "User intent → Query",
    detail: "Researchers ask in plain English. We capture context and optional clarifications before sending to the backend.",
  },
  {
    title: "LLM reasoning",
    detail: "The Gemini-powered engine inspects the ask, flags ambiguous terms, and requests missing details (e.g., define \"elderly\").",
  },
  {
    title: "Query builder",
    detail: "Clarified constraints become SQL with safe parameters and join logic across patient and sample tables.",
  },
  {
    title: "Database + results",
    detail: "SQLite executes the generated SQL and returns rows plus summaries that feed the UI chips, stats, and charts.",
  },
];

const layers = [
  {
    label: "Layer 5",
    name: "UI (React)",
    desc: "Search bar, clarifications, table, and charts stitched with Tailwind and Recharts.",
  },
  {
    label: "Layer 4",
    name: "API (Flask)",
    desc: "`POST /api/cohort` receives the query payload and orchestrates LLM + SQL generation.",
  },
  {
    label: "Layer 3",
    name: "LLM Brain",
    desc: "Understands intent, surfaces warnings, and asks targeted questions when terms are fuzzy.",
  },
  {
    label: "Layer 2",
    name: "Query Builder",
    desc: "Translates clarified filters into safe SQL across patient and sample tables.",
  },
  {
    label: "Layer 1",
    name: "SQLite DB",
    desc: "Stores cohort data, executes queries, and streams rows back to the API layer.",
  },
];

const patientColumns = [
  { name: "patient_id", type: "number" },
  { name: "centre_id", type: "number" },
  { name: "cohort", type: "string" },
  { name: "gender", type: "string" },
  { name: "self_reported_race", type: "string" },
  { name: "self_reported_ethnicity", type: "string" },
  { name: "age_at_diagnosis", type: "number" },
  { name: "prior_malignancy", type: "string" },
  { name: "publication", type: "string" },
];

const sampleColumns = [
  { name: "sample_id", type: "string" },
  { name: "patient_id", type: "number" },
  { name: "timepoint", type: "number" },
  { name: "is_replapse", type: "string" },
  { name: "is_denovo", type: "string" },
  { name: "is_transformed", type: "string" },
  { name: "specific_dx_at_acquisition_mdsmpn", type: "boolean" },
  { name: "non_aml_mdsmpn_specific_dx_at_acquisition", type: "boolean" },
  { name: "dx_at_inclusion", type: "string" },
  { name: "specific_dx_at_inclusion", type: "string" },
  { name: "eln2017_criteria", type: "string" },
  { name: "dx_at_specimen_acquisition", type: "string" },
  { name: "specific_dx_at_acquisition", type: "string" },
  { name: "age_at_specimen_acquisition", type: "number" },
  { name: "specimen_groups", type: "string" },
  { name: "disease_stage_at_specimen_collection", type: "string" },
  { name: "specimen_type", type: "string" },
  { name: "rnaseq_availability", type: "string" },
  { name: "exomeseq_available", type: "string" },
];

const examplePatient = {
  patient_id: 2757,
  centre_id: 3,
  cohort: "Waves3+4",
  gender: "Male",
  self_reported_race: "",
  self_reported_ethnicity: "",
  age_at_diagnosis: "",
  prior_malignancy: "",
  publication: "https://www.sciencedirect.com/science/article/pii/S1535610822003129",
};

const exampleSample = {
  sample_id: "BA2102D",
  patient_id: 2476,
  timepoint: 0,
  is_replapse: "FALSE",
  is_denovo: "FALSE",
  is_transformed: "FALSE",
  dx_at_inclusion: "ACUTE MYELOID LEUKAEMIA (AML) AND RELATED PRECURSOR NEOPLASMS",
  specific_dx_at_inclusion: "AML with mutated NPM1",
  eln2017_criteria: "Intermediate",
  disease_stage_at_specimen_collection: "Initial Diagnosis",
  specimen_type: "Bone Marrow Aspirate",
  rnaseq_availability: "n",
  exomeseq_available: "y",
};

export default function DocsPage() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 via-white to-emerald-50/60 dark:from-slate-900 dark:via-slate-900 dark:to-slate-900 animate-fade-slide">
      <div className="max-w-6xl mx-auto px-6 py-12 space-y-12">
        <section className="bg-white/80 dark:bg-slate-800/80 backdrop-blur rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xl shadow-emerald-50/80 dark:shadow-slate-900/60 overflow-hidden transition-colors duration-200">
          <div className="grid grid-cols-1 md:grid-cols-5">
            <div className="md:col-span-3 p-10 space-y-4">
              <span className="inline-flex items-center gap-2 text-sm font-semibold text-emerald-700 dark:text-emerald-100 bg-emerald-50 dark:bg-emerald-500/20 border border-emerald-100 dark:border-emerald-500/30 px-3 py-1 rounded-full">
                New · Guided AI + SQL
              </span>
              <h1 className="text-3xl md:text-4xl font-bold text-ink-900 dark:text-white leading-tight">
                Build research cohorts without wrangling SQL.
              </h1>
              <p className="text-lg text-ink-600 dark:text-slate-300">
                Type what you need in everyday language. The system clarifies vague terms, constructs SQL safely, and visualizes the cohort with chips, tables, and charts.
              </p>
              <div className="flex flex-wrap gap-3 text-sm">
                <span className="px-3 py-2 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-100 dark:bg-indigo-500/20 dark:text-indigo-100 dark:border-indigo-500/30">LLM-powered clarifications</span>
                <span className="px-3 py-2 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-100 dark:bg-emerald-500/20 dark:text-emerald-100 dark:border-emerald-500/30">Deterministic SQL builder</span>
                <span className="px-3 py-2 rounded-full bg-amber-50 text-amber-700 border border-amber-100 dark:bg-amber-500/20 dark:text-amber-100 dark:border-amber-500/30">Patient + sample coverage</span>
              </div>
            </div>
            <div className="md:col-span-2 bg-gradient-to-br from-indigo-500 via-emerald-400 to-teal-300 text-white p-10 flex flex-col justify-between">
              <div className="space-y-3">
                <p className="text-sm uppercase tracking-[0.2em] text-white/80">Fast path</p>
                <h2 className="text-2xl font-bold">How it works</h2>
                <ul className="space-y-2 text-sm text-white/90">
                  {steps.map((step) => (
                    <li key={step.title} className="flex gap-3">
                      <span className="mt-1 h-2 w-2 rounded-full bg-white" />
                      <div>
                        <p className="font-semibold">{step.title}</p>
                        <p className="text-white/80 leading-snug">{step.detail}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="mt-6 grid grid-cols-2 gap-3 text-xs text-emerald-50/90">
                <div className="bg-white/10 rounded-lg p-4 border border-white/20">
                  <p className="font-semibold">Clarifications</p>
                  <p className="text-white/80">Prompts you when terms like "elderly" or "high risk" need precise bounds.</p>
                </div>
                <div className="bg-white/10 rounded-lg p-4 border border-white/20">
                  <p className="font-semibold">Transparency</p>
                  <p className="text-white/80">View generated SQL, params, and LLM mode via the debug drawer.</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="grid gap-6 lg:grid-cols-2">
          <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-md p-8 space-y-6 transition-colors duration-200">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-indigo-100 dark:bg-indigo-500/20 text-indigo-700 dark:text-indigo-100 font-bold flex items-center justify-center">1</div>
              <div>
                <p className="text-sm uppercase tracking-wide text-ink-300 dark:text-slate-400">End-to-end flow</p>
                <p className="text-lg font-semibold text-ink-900 dark:text-white">From intent to insights</p>
              </div>
            </div>
            <ol className="space-y-3 text-sm text-ink-700 dark:text-slate-300 list-decimal list-inside">
              <li>Type a cohort request (e.g., "patients with AML and WBC over 50K").</li>
              <li>LLM flags fuzzy terms and asks clarifying questions only when needed.</li>
              <li>Clarified filters feed the query builder, generating parameterized SQL.</li>
              <li>SQLite runs the query; backend returns rows plus summary stats.</li>
              <li>Frontend renders filter chips, pagination, charts, and an optional debug drawer.</li>
            </ol>
          </div>

          <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-md p-8 space-y-6 transition-colors duration-200">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-100 font-bold flex items-center justify-center">2</div>
              <div>
                <p className="text-sm uppercase tracking-wide text-ink-300 dark:text-slate-400">Architecture layers</p>
                <p className="text-lg font-semibold text-ink-900 dark:text-white">Quick stack snapshot</p>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
              {layers.map((layer) => (
                <div key={layer.label} className="border border-slate-100 dark:border-slate-700 rounded-xl p-4 bg-slate-50/60 dark:bg-slate-800/60 transition-colors duration-200">
                  <p className="text-xs font-semibold text-ink-400 dark:text-slate-400">{layer.label}</p>
                  <p className="font-semibold text-ink-900 dark:text-white">{layer.name}</p>
                  <p className="text-ink-600 dark:text-slate-300 leading-snug mt-1">{layer.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-md p-8 space-y-8 transition-colors duration-200">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div className="space-y-2">
              <p className="text-sm uppercase tracking-wide text-ink-300 dark:text-slate-400">Data model</p>
              <h3 className="text-xl font-semibold text-ink-900 dark:text-white">Database structure (SQLite)</h3>
              <p className="text-ink-600 dark:text-slate-300 text-sm max-w-2xl">
                Two core tables (from the architecture deep dive) power cohort queries. Most filters target `patient`; molecular and specimen attributes come from `sample`. Tables join on `patient_id`.
              </p>
            </div>
            <div className="flex flex-wrap gap-2 text-xs font-semibold">
              <span className="px-3 py-1 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-100 dark:bg-indigo-500/20 dark:text-indigo-100 dark:border-indigo-500/30">patient_id is the join key</span>
              <span className="px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-100 dark:bg-emerald-500/20 dark:text-emerald-100 dark:border-emerald-500/30">Demographics + specimens</span>
            </div>
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            <div className="border border-slate-100 dark:border-slate-700 rounded-2xl p-5 bg-slate-50/70 dark:bg-slate-900/40 shadow-sm transition-colors duration-200">
              <div className="flex items-center justify-between mb-3">
                <div>
                  <p className="text-xs font-semibold text-ink-400">Table</p>
                  <p className="text-lg font-semibold text-ink-900 dark:text-white">patient</p>
                </div>
                <span className="text-xs px-2 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-100 dark:bg-emerald-500/20 dark:text-emerald-100 dark:border-emerald-500/30">Demographics</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm min-w-0">
                {patientColumns.map((col) => (
                  <div key={col.name} className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 min-w-0 transition-colors duration-200">
                    <p className="font-semibold text-ink-900 dark:text-white text-sm leading-tight break-words">{col.name}</p>
                    <p className="text-ink-500 dark:text-slate-400 text-[11px] uppercase tracking-wide">{col.type}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="border border-slate-100 dark:border-slate-700 rounded-2xl p-5 bg-slate-50/70 dark:bg-slate-900/40 shadow-sm transition-colors duration-200">
              <div className="flex items-center justify-between mb-3">
                <div>
                  <p className="text-xs font-semibold text-ink-400">Table</p>
                  <p className="text-lg font-semibold text-ink-900 dark:text-white">sample</p>
                </div>
                <span className="text-xs px-2 py-1 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-100 dark:bg-indigo-500/20 dark:text-indigo-100 dark:border-indigo-500/30">Specimens</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm min-w-0">
                {sampleColumns.map((col) => (
                  <div key={col.name} className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 min-w-0 transition-colors duration-200">
                    <p className="font-semibold text-ink-900 dark:text-white text-sm leading-tight break-words">{col.name}</p>
                    <p className="text-ink-500 dark:text-slate-400 text-[11px] uppercase tracking-wide">{col.type}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="border border-emerald-100 dark:border-emerald-500/40 bg-emerald-50/60 dark:bg-emerald-500/10 rounded-2xl p-4 text-sm transition-colors duration-200">
              <div className="flex items-center justify-between mb-2">
                <p className="font-semibold text-ink-900 dark:text-white">Example patient row</p>
                <span className="text-xs px-2 py-1 rounded-full bg-white dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-100 border border-emerald-200 dark:border-emerald-500/30">patient</span>
              </div>
              <dl className="grid grid-cols-2 gap-2 min-w-0">
                {Object.entries(examplePatient).map(([k, v]) => (
                  <div key={k} className="bg-white dark:bg-slate-900/60 border border-emerald-100 dark:border-emerald-500/30 rounded-lg px-2 py-1 min-w-0 transition-colors duration-200">
                    <dt className="text-[11px] uppercase tracking-wide text-emerald-700 dark:text-emerald-200 break-words">{k}</dt>
                    <dd className="text-ink-900 dark:text-slate-100 text-xs break-words">{v || "—"}</dd>
                  </div>
                ))}
              </dl>
            </div>
            <div className="border border-indigo-100 dark:border-indigo-500/40 bg-indigo-50/60 dark:bg-indigo-500/10 rounded-2xl p-4 text-sm transition-colors duration-200">
              <div className="flex items-center justify-between mb-2">
                <p className="font-semibold text-ink-900 dark:text-white">Example sample row</p>
                <span className="text-xs px-2 py-1 rounded-full bg-white dark:bg-indigo-500/20 text-indigo-700 dark:text-indigo-100 border border-indigo-200 dark:border-indigo-500/30">sample</span>
              </div>
              <dl className="grid grid-cols-2 gap-2 min-w-0">
                {Object.entries(exampleSample).map(([k, v]) => (
                  <div key={k} className="bg-white dark:bg-slate-900/60 border border-indigo-100 dark:border-indigo-500/30 rounded-lg px-2 py-1 min-w-0 transition-colors duration-200">
                    <dt className="text-[11px] uppercase tracking-wide text-indigo-700 dark:text-indigo-200 break-words">{k}</dt>
                    <dd className="text-ink-900 dark:text-slate-100 text-xs break-words">{v || "—"}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        </section>

        <section className="bg-gradient-to-r from-indigo-50 via-white to-emerald-50 dark:from-slate-800 dark:via-slate-800 dark:to-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl p-8 shadow-sm transition-colors duration-200">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6">
            <div className="space-y-2">
              <p className="text-sm uppercase tracking-wide text-ink-300 dark:text-slate-400">What makes it safe</p>
              <h3 className="text-xl font-semibold text-ink-900 dark:text-white">Guardrails baked in</h3>
              <p className="text-ink-600 dark:text-slate-300 text-sm max-w-2xl">
                We keep the LLM in a bounded role: it proposes filters, while SQL generation and execution stay deterministic and parameterized. The UI highlights warnings and exposes the debug payload for transparency.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm w-full md:w-auto">
              <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-4 shadow-sm transition-colors duration-200">
                <p className="font-semibold text-ink-900 dark:text-white">Clarification-first</p>
                <p className="text-ink-600 dark:text-slate-300">Asks before querying when terms like age ranges or risk categories are ambiguous.</p>
              </div>
              <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-4 shadow-sm transition-colors duration-200">
                <p className="font-semibold text-ink-900 dark:text-white">Debug drawer</p>
                <p className="text-ink-600 dark:text-slate-300">Inspect LLM mode, SQL, parameters, and sample rows directly in the app.</p>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
