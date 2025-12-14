import { useMemo, useState } from "react";
import { fetchCohort } from "../api/cohortApi.js";
import ClarificationDialog from "../components/ClarificationDialog.jsx";
import CohortSummary from "../components/CohortSummary.jsx";
import FilterChips from "../components/FilterChips.jsx";
import PatientsTable from "../components/PatientsTable.jsx";
import SearchBar from "../components/SearchBar.jsx";
import StatsCharts from "../components/StatsCharts.jsx";

const PAGE_SIZE = 20;

export default function CohortBuilderPage() {
  const [query, setQuery] = useState("");
  const [showExamples, setShowExamples] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);
  const [clarificationPrompt, setClarificationPrompt] = useState(null);
  const [clarifications, setClarifications] = useState([]);
  const [page, setPage] = useState(1);
  const [debugInfo, setDebugInfo] = useState(null);
  const [showDebug, setShowDebug] = useState(false);

  const loadCohort = async (opts = {}) => {
    const payload = {
      query: opts.query !== undefined ? opts.query : query,
      page: opts.page || 1,
      pageSize: PAGE_SIZE,
      clarifications: opts.clarifications !== undefined ? opts.clarifications : clarifications,
    };
    setLoading(true);
    setError("");
    try {
      const data = await fetchCohort(payload);
      setDebugInfo(data.debug || null);
      
      // Check for warnings about unsupported terms
      if (data.has_warnings && data.warnings) {
        const warningMsg = data.warnings.join(" ");
        setError(warningMsg);
        setResult(null);
        return;
      }
      
      if (data.requires_clarification) {
        setClarificationPrompt({
          questions: data.clarification_questions || [],
          fields: data.clarification_fields || [],
        });
        setResult(null);
      } else {
        setResult(data);
        setClarificationPrompt(null);
        setPage(payload.page);
      }
    } catch (err) {
      setError(err?.response?.data?.error || err.message || "Request failed");
      setDebugInfo(err?.response?.data?.debug || null);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitQuery = () => {
    setClarifications([]);
    setPage(1);
    loadCohort({ page: 1, clarifications: [] });
  };

  const handleClarificationSubmit = (answers) => {
    const merged = clarifications.concat(answers);
    setClarifications(merged);
    setClarificationPrompt(null);
    loadCohort({ page: 1, clarifications: merged });
  };

  const handlePageChange = (nextPage) => {
    loadCohort({ page: nextPage });
  };

  const chartData = useMemo(() => {
    if (!result) return { ageBuckets: [], genderCounts: {} };
    const ageKey = result.summary?.age_min !== undefined ? "age_at_diagnosis" : null;
    const patients = result.patients || [];

    let ageBuckets = [];
    if (ageKey) {
      const buckets = [
        { label: "0-20", min: 0, max: 20 },
        { label: "21-40", min: 21, max: 40 },
        { label: "41-60", min: 41, max: 60 },
        { label: "61-80", min: 61, max: 80 },
        { label: "81+", min: 81, max: 200 },
      ];
      ageBuckets = buckets.map((b) => ({
        ...b,
        count: patients.filter((p) => {
          const val = Number(p[ageKey]);
          return !Number.isNaN(val) && val >= b.min && val <= b.max;
        }).length,
      }));
    }

    const genderCounts = result.summary?.gender_counts || {};
    return { ageBuckets, genderCounts };
  }, [result]);

  const quickQueries = [
    "patients with aml and age over 60",
    "female patients with mds and rnaseq available",
    "samples with dx_at_inclusion contains acute myeloid leukemia",
    "patients in waves1+2 with prior malignancy = yes",
    "samples where specimen_type is blood and disease_stage_at_specimen_collection is relapse",
    "male patients with eln2017_criteria = adverse and age between 30 and 50",
  ];

  return (
    <div className="max-w-7xl mx-auto px-6 py-10 space-y-6 animate-fade-slide">
      <div className="bg-white/80 dark:bg-slate-800/80 backdrop-blur rounded-3xl border border-slate-200 dark:border-slate-700 shadow-xl shadow-indigo-50/60 dark:shadow-slate-900/50 p-8 space-y-6 transition-colors duration-200">
        <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="space-y-2">
            <p className="text-sm uppercase tracking-wide text-ink-300 dark:text-slate-400">LLM-powered</p>
            <h1 className="text-3xl font-bold text-ink-900 dark:text-white">Cohort Builder</h1>
            <p className="text-ink-500 dark:text-slate-300">
              Build cohorts over patient and sample tables with free-text search and guided clarifications.
            </p>
            <div className="flex flex-wrap gap-2 text-xs">
              <span className="px-3 py-1 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-100 dark:bg-indigo-500/20 dark:text-indigo-100 dark:border-indigo-500/30">Clarification-aware</span>
              <span className="px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-100 dark:bg-emerald-500/20 dark:text-emerald-100 dark:border-emerald-500/30">Deterministic SQL</span>
              <span className="px-3 py-1 rounded-full bg-amber-50 text-amber-700 border border-amber-100 dark:bg-amber-500/20 dark:text-amber-100 dark:border-amber-500/30">Transparent debug</span>
            </div>
          </div>
          <div className="px-4 py-2 rounded-2xl bg-gradient-to-r from-indigo-500 to-emerald-400 text-white shadow-lg">
            <p className="text-xs uppercase tracking-[0.2em] text-white/80">Stack</p>
            <p className="font-semibold">Flask API · React UI</p>
          </div>
        </header>

        <div className="bg-slate-50/80 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-700 rounded-2xl p-4 transition-colors duration-200">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 text-sm text-ink-600 dark:text-slate-200">
            <p className="flex items-center gap-2"><span className="h-2 w-2 rounded-full bg-emerald-500" /> Ask in natural language; we only prompt for clarifications when terms are fuzzy.</p>
            <p className="flex items-center gap-2"><span className="h-2 w-2 rounded-full bg-indigo-500" /> Toggle the debug drawer to inspect SQL and parameters.</p>
          </div>
        </div>

        <SearchBar
          query={query}
          onChange={setQuery}
          onSubmit={handleSubmitQuery}
          loading={loading}
        />

        <div className="bg-slate-50/80 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-700 rounded-2xl p-4 space-y-3 transition-colors duration-200">
          <button
            type="button"
            onClick={() => setShowExamples((v) => !v)}
            className="w-full flex items-center justify-between text-sm font-semibold text-ink-800 dark:text-slate-100"
          >
            <span className="flex items-center gap-2">
              <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-indigo-100 text-indigo-700 text-xs font-bold dark:bg-indigo-500/30 dark:text-indigo-100">?</span>
              Quick example queries
            </span>
            <span className="text-xs text-ink-500">{showExamples ? "Hide" : "Show"}</span>
          </button>
          {showExamples && (
            <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
              {quickQueries.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => {
                    setQuery(q);
                    loadCohort({ page: 1, clarifications: [], query: q });
                  }}
                  className="text-left group bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-indigo-200 dark:hover:border-indigo-400 rounded-2xl p-4 transition-all shadow-sm hover:shadow-md"
                >
                  <p className="text-xs uppercase tracking-wide text-ink-300 dark:text-slate-400">Example query</p>
                  <p className="text-ink-900 dark:text-slate-50 font-semibold mt-1 leading-snug group-hover:text-indigo-700 dark:group-hover:text-indigo-300">{q}</p>
                  <span className="inline-flex items-center gap-1 text-xs text-indigo-600 dark:text-indigo-300 mt-2">Use this ↗</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {error && (
        <div className="bg-gradient-to-r from-amber-50 to-orange-50 dark:from-amber-500/20 dark:to-orange-500/20 border-2 border-amber-400 dark:border-amber-500 rounded-xl px-6 py-5 shadow-lg transition-colors duration-200">
          <div className="flex items-start gap-4">
            <div className="flex-shrink-0 text-3xl mt-1">⚠️</div>
            <div className="flex-1">
              <h3 className="font-bold text-amber-900 dark:text-amber-100 text-lg mb-3 flex items-center gap-2">
                Unable to Process Query
              </h3>
              <div className="space-y-2 text-sm">
                {error.split('\n').map((line, idx) => {
                  if (line.includes('❌')) {
                    return (
                      <p key={idx} className="text-red-700 dark:text-red-100 font-semibold bg-red-50 dark:bg-red-500/20 px-3 py-2 rounded-md border border-red-200 dark:border-red-500/50">
                        {line}
                      </p>
                    );
                  }
                  if (line.includes('✅')) {
                    return (
                      <p key={idx} className="text-green-700 dark:text-green-100 font-medium bg-green-50 dark:bg-green-500/20 px-3 py-2 rounded-md border border-green-200 dark:border-green-500/50">
                        {line}
                      </p>
                    );
                  }
                  return <p key={idx} className="text-amber-800 dark:text-amber-50">{line}</p>;
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {result && (
        <div className="space-y-4">
          <FilterChips filters={result.filters} logicalOperator={result.logical_operator} />
          <CohortSummary
            total={result.total_patients}
            summary={result.summary}
            page={result.page}
            totalPages={result.total_pages}
            onPageChange={handlePageChange}
            loading={loading}
          />
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
            <div className="lg:col-span-3 bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-100 dark:border-slate-700 p-4 transition-colors duration-200">
              <PatientsTable
                patients={result.patients}
                page={result.page}
                totalPages={result.total_pages}
                onPageChange={handlePageChange}
                loading={loading}
              />
            </div>
            <div className="lg:col-span-2 bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-100 dark:border-slate-700 p-4 transition-colors duration-200">
              <StatsCharts ageBuckets={chartData.ageBuckets} genderCounts={chartData.genderCounts} />
            </div>
          </div>
        </div>
      )}

      {clarificationPrompt && (
        <ClarificationDialog
          prompt={clarificationPrompt}
          onSubmit={handleClarificationSubmit}
          onCancel={() => setClarificationPrompt(null)}
        />
      )}

      {debugInfo && (
        <div className="bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden transition-colors duration-200">
          <button
            onClick={() => setShowDebug(!showDebug)}
            className="w-full px-4 py-3 bg-slate-100 dark:bg-slate-800 text-left font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 flex items-center justify-between"
          >
            <span>🔍 Debug Info</span>
            <span className="text-sm">{showDebug ? "▼" : "▶"}</span>
          </button>
          {showDebug && (
            <div className="p-4 space-y-3 text-xs font-mono">
              <div>
                <div className="font-semibold text-slate-600 dark:text-slate-200 mb-1">LLM Mode</div>
                <div className="bg-white dark:bg-slate-800 p-2 rounded border border-slate-200 dark:border-slate-700">{debugInfo.llm_mode} ({debugInfo.llm_model})</div>
              </div>
              <div>
                <div className="font-semibold text-slate-600 dark:text-slate-200 mb-1">User Query</div>
                <div className="bg-white dark:bg-slate-800 p-2 rounded border border-slate-200 dark:border-slate-700">{debugInfo.user_query}</div>
              </div>
              <div>
                <div className="font-semibold text-slate-600 dark:text-slate-200 mb-1">LLM Raw Response</div>
                <pre className="bg-white dark:bg-slate-800 p-2 rounded border border-slate-200 dark:border-slate-700 overflow-auto max-h-40">{JSON.stringify(debugInfo.llm_raw_response, null, 2)}</pre>
              </div>
              {debugInfo.sql && (
                <>
                  <div>
                    <div className="font-semibold text-slate-600 dark:text-slate-200 mb-1">SQL Query</div>
                    <pre className="bg-white dark:bg-slate-800 p-2 rounded border border-slate-200 dark:border-slate-700 overflow-auto">{debugInfo.sql}</pre>
                  </div>
                  <div>
                    <div className="font-semibold text-slate-600 dark:text-slate-200 mb-1">SQL Params</div>
                    <pre className="bg-white dark:bg-slate-800 p-2 rounded border border-slate-200 dark:border-slate-700 overflow-auto">{JSON.stringify(debugInfo.sql_params, null, 2)}</pre>
                  </div>
                  <div>
                    <div className="font-semibold text-slate-600 dark:text-slate-200 mb-1">Results</div>
                    <div className="bg-white dark:bg-slate-800 p-2 rounded border border-slate-200 dark:border-slate-700">
                      Total: {debugInfo.total_patients_from_count} | Rows returned: {debugInfo.rows_returned}
                    </div>
                  </div>
                  {debugInfo.sample_row && (
                    <div>
                      <div className="font-semibold text-slate-600 dark:text-slate-200 mb-1">Sample Row</div>
                      <pre className="bg-white dark:bg-slate-800 p-2 rounded border border-slate-200 dark:border-slate-700 overflow-auto max-h-40">{JSON.stringify(debugInfo.sample_row, null, 2)}</pre>
                    </div>
                  )}
                </>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
