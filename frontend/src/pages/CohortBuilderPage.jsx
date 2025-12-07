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
      query,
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

  return (
    <div className="max-w-7xl mx-auto px-6 py-8 space-y-6">
      <header className="flex items-center justify-between">
        <div>
          <p className="text-sm uppercase tracking-wide text-ink-300">LLM-powered</p>
          <h1 className="text-3xl font-bold text-ink-900">Cohort Builder</h1>
          <p className="text-ink-500 mt-1">
            Build cohorts over patient and sample tables with free-text search and guided clarifications.
          </p>
        </div>
        <div className="px-3 py-1 rounded-full bg-white shadow text-xs text-ink-500 border border-slate-200">
          Backend: Flask · Frontend: React
        </div>
      </header>

      <SearchBar
        query={query}
        onChange={setQuery}
        onSubmit={handleSubmitQuery}
        loading={loading}
      />

      {error && (
        <div className="bg-gradient-to-r from-amber-50 to-orange-50 border-2 border-amber-400 rounded-xl px-6 py-5 shadow-lg">
          <div className="flex items-start gap-4">
            <div className="flex-shrink-0 text-3xl mt-1">⚠️</div>
            <div className="flex-1">
              <h3 className="font-bold text-amber-900 text-lg mb-3 flex items-center gap-2">
                Unable to Process Query
              </h3>
              <div className="space-y-2 text-sm">
                {error.split('\n').map((line, idx) => {
                  if (line.includes('❌')) {
                    return (
                      <p key={idx} className="text-red-700 font-semibold bg-red-50 px-3 py-2 rounded-md border border-red-200">
                        {line}
                      </p>
                    );
                  }
                  if (line.includes('✅')) {
                    return (
                      <p key={idx} className="text-green-700 font-medium bg-green-50 px-3 py-2 rounded-md border border-green-200">
                        {line}
                      </p>
                    );
                  }
                  return <p key={idx} className="text-amber-800">{line}</p>;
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
            <div className="lg:col-span-3 bg-white rounded-xl shadow-sm border border-slate-100 p-4">
              <PatientsTable
                patients={result.patients}
                page={result.page}
                totalPages={result.total_pages}
                onPageChange={handlePageChange}
                loading={loading}
              />
            </div>
            <div className="lg:col-span-2 bg-white rounded-xl shadow-sm border border-slate-100 p-4">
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
        <div className="bg-slate-50 border border-slate-200 rounded-xl overflow-hidden">
          <button
            onClick={() => setShowDebug(!showDebug)}
            className="w-full px-4 py-3 bg-slate-100 text-left font-medium text-slate-700 hover:bg-slate-200 flex items-center justify-between"
          >
            <span>🔍 Debug Info</span>
            <span className="text-sm">{showDebug ? "▼" : "▶"}</span>
          </button>
          {showDebug && (
            <div className="p-4 space-y-3 text-xs font-mono">
              <div>
                <div className="font-semibold text-slate-600 mb-1">LLM Mode</div>
                <div className="bg-white p-2 rounded border border-slate-200">{debugInfo.llm_mode} ({debugInfo.llm_model})</div>
              </div>
              <div>
                <div className="font-semibold text-slate-600 mb-1">User Query</div>
                <div className="bg-white p-2 rounded border border-slate-200">{debugInfo.user_query}</div>
              </div>
              <div>
                <div className="font-semibold text-slate-600 mb-1">LLM Raw Response</div>
                <pre className="bg-white p-2 rounded border border-slate-200 overflow-auto max-h-40">{JSON.stringify(debugInfo.llm_raw_response, null, 2)}</pre>
              </div>
              {debugInfo.sql && (
                <>
                  <div>
                    <div className="font-semibold text-slate-600 mb-1">SQL Query</div>
                    <pre className="bg-white p-2 rounded border border-slate-200 overflow-auto">{debugInfo.sql}</pre>
                  </div>
                  <div>
                    <div className="font-semibold text-slate-600 mb-1">SQL Params</div>
                    <pre className="bg-white p-2 rounded border border-slate-200 overflow-auto">{JSON.stringify(debugInfo.sql_params, null, 2)}</pre>
                  </div>
                  <div>
                    <div className="font-semibold text-slate-600 mb-1">Results</div>
                    <div className="bg-white p-2 rounded border border-slate-200">
                      Total: {debugInfo.total_patients_from_count} | Rows returned: {debugInfo.rows_returned}
                    </div>
                  </div>
                  {debugInfo.sample_row && (
                    <div>
                      <div className="font-semibold text-slate-600 mb-1">Sample Row</div>
                      <pre className="bg-white p-2 rounded border border-slate-200 overflow-auto max-h-40">{JSON.stringify(debugInfo.sample_row, null, 2)}</pre>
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
