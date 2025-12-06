export default function CohortSummary({ total, summary, page, totalPages, onPageChange, loading }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
      <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
        <p className="text-sm text-ink-500">Total patients</p>
        <p className="text-2xl font-bold text-ink-900">{total ?? 0}</p>
      </div>
      <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
        <p className="text-sm text-ink-500">Age (min / avg / max)</p>
        <p className="text-lg font-semibold text-ink-900">
          {summary?.age_min !== undefined
            ? `${summary.age_min} / ${summary.age_avg} / ${summary.age_max}`
            : "n/a"}
        </p>
      </div>
      <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
        <p className="text-sm text-ink-500">Gender distribution</p>
        <p className="text-lg font-semibold text-ink-900">
          {summary?.gender_counts
            ? Object.entries(summary.gender_counts)
                .map(([g, c]) => `${g}: ${c}`)
                .join(" · ")
            : "n/a"}
        </p>
      </div>
      <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm flex items-center justify-between gap-2">
        <div>
          <p className="text-sm text-ink-500">Page</p>
          <p className="text-lg font-semibold text-ink-900">
            {page} / {totalPages || 1}
          </p>
        </div>
        <div className="flex gap-2">
          <button
            disabled={loading || page <= 1}
            onClick={() => onPageChange(Math.max(page - 1, 1))}
            className="px-3 py-2 border border-slate-200 rounded-lg disabled:opacity-50"
          >
            Prev
          </button>
          <button
            disabled={loading || page >= totalPages}
            onClick={() => onPageChange(page + 1)}
            className="px-3 py-2 border border-slate-200 rounded-lg disabled:opacity-50"
          >
            Next
          </button>
        </div>
      </div>
    </div>
  );
}
