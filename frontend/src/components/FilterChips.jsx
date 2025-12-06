function formatValue(val) {
  if (Array.isArray(val)) return val.join(" – ");
  if (val === null || val === undefined) return "?";
  return String(val);
}

export default function FilterChips({ filters = [], logicalOperator = "AND" }) {
  if (!filters.length) return null;
  return (
    <div className="flex flex-wrap gap-2">
      {filters.map((f, idx) => (
        <span
          key={`${f.table}-${f.column}-${idx}`}
          className="inline-flex items-center gap-2 bg-white border border-slate-200 text-ink-800 px-3 py-1 rounded-full text-sm shadow-sm"
        >
          <span className="text-ink-500 text-xs uppercase">{f.table}</span>
          <span className="font-semibold">{f.column}</span>
          <span className="text-ink-500">{f.operator}</span>
          <span>{formatValue(f.value)}</span>
        </span>
      ))}
      <span className="text-xs text-ink-500 flex items-center">{logicalOperator} logic</span>
    </div>
  );
}
