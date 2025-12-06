const preferredColumns = [
  "patient_id",
  "centre_id",
  "cohort",
  "gender",
  "self_reported_race",
  "self_reported_ethnicity",
  "age_at_diagnosis",
  "dx_at_inclusion",
  "specimen_type",
  "disease_stage_at_specimen_collection",
  "match_confidence",
];

function pickColumns(patients) {
  if (!patients?.length) return [];
  const keys = Object.keys(patients[0]);
  const chosen = preferredColumns.filter((c) => keys.includes(c));
  const extras = keys.filter((k) => !chosen.includes(k)).slice(0, 4);
  return [...chosen, ...extras].slice(0, 10);
}

function ConfidenceBar({ score }) {
  const pct = Math.round((score || 0) * 100);
  return (
    <div className="w-full">
      <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
        <div
          className="h-full bg-accent-500"
          style={{ width: `${Math.min(100, pct)}%` }}
        />
      </div>
      <span className="text-xs text-ink-500">{pct}%</span>
    </div>
  );
}

export default function PatientsTable({ patients = [], page, totalPages, onPageChange, loading }) {
  const columns = pickColumns(patients);

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold">Patients</h3>
        <div className="flex gap-2 text-sm">
          <button
            disabled={loading || page <= 1}
            onClick={() => onPageChange(Math.max(page - 1, 1))}
            className="px-3 py-1 rounded-lg border border-slate-200 disabled:opacity-50"
          >
            Prev
          </button>
          <button
            disabled={loading || page >= totalPages}
            onClick={() => onPageChange(page + 1)}
            className="px-3 py-1 rounded-lg border border-slate-200 disabled:opacity-50"
          >
            Next
          </button>
        </div>
      </div>
      <div className="overflow-auto">
        <table className="min-w-full text-sm">
          <thead className="bg-slate-100 text-ink-700">
            <tr>
              {columns.map((c) => (
                <th key={c} className="text-left px-3 py-2 whitespace-nowrap">
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {patients.map((row, idx) => (
              <tr key={idx} className="border-b border-slate-100">
                {columns.map((c) => (
                  <td key={c} className="px-3 py-2 whitespace-nowrap text-ink-800">
                    {c === "match_confidence" ? (
                      <ConfidenceBar score={row[c]} />
                    ) : (
                      String(row[c] ?? "")
                    )}
                  </td>
                ))}
              </tr>
            ))}
            {!patients.length && (
              <tr>
                <td className="px-3 py-4 text-ink-500" colSpan={columns.length || 1}>
                  {loading ? "Loading..." : "No patients found"}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
