export default function SearchBar({ query, onChange, onSubmit, loading }) {
  return (
    <div className="bg-white border border-slate-200 rounded-xl shadow-sm p-4 flex gap-3 items-center">
      <input
        value={query}
        onChange={(e) => onChange(e.target.value)}
        placeholder="e.g., show elderly female patients with leukemia"
        className="flex-1 px-4 py-3 rounded-lg border border-slate-200 focus:border-accent-500"
      />
      <button
        onClick={onSubmit}
        disabled={loading || !query.trim()}
        className="px-5 py-3 rounded-lg bg-ink-900 text-white font-semibold disabled:opacity-50"
      >
        {loading ? "Thinking..." : "Run"}
      </button>
    </div>
  );
}
