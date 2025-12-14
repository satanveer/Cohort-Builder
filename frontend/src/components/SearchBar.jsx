export default function SearchBar({ query, onChange, onSubmit, loading }) {
  return (
    <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl shadow-sm p-4 flex gap-3 items-center transition-colors duration-200">
      <input
        value={query}
        onChange={(e) => onChange(e.target.value)}
        placeholder="e.g., show elderly female patients with leukemia"
        className="flex-1 px-4 py-3 rounded-lg border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-900 text-ink-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:border-accent-500 focus:ring-2 focus:ring-accent-400/50 transition-all duration-150"
      />
      <button
        onClick={onSubmit}
        disabled={loading || !query.trim()}
        className="px-5 py-3 rounded-lg bg-ink-900 dark:bg-white text-white dark:text-slate-900 font-semibold disabled:opacity-50 transition-all duration-150 hover:translate-y-[-1px] disabled:hover:translate-y-0"
      >
        {loading ? "Thinking..." : "Run"}
      </button>
    </div>
  );
}
