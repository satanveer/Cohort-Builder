import { useState } from "react";

export default function ClarificationDialog({ prompt, onSubmit, onCancel }) {
  const [answers, setAnswers] = useState([]);

  const handleAnswer = (field, value) => {
    const existing = answers.filter((a) => a.column !== field.column);
    setAnswers([...existing, { column: field.column, value, table: field.table || "patient" }]);
  };

  const handleFreeText = (field, e) => handleAnswer(field, e.target.value);

  const ready = prompt.fields.every((f) => answers.find((a) => a.column === f.column));
  
  const isSelected = (field, option) => {
    const answer = answers.find((a) => a.column === field.column);
    return answer && answer.value === option;
  };

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-xl p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-ink-500">We need a bit more info</p>
            <h3 className="text-xl font-semibold">Clarify the request</h3>
            <p className="text-xs text-ink-400 mt-1">Please select one option from each question below</p>
          </div>
          <button onClick={onCancel} className="text-ink-500 hover:text-ink-900">✕</button>
        </div>

        <div className="space-y-4">
          {(prompt.fields || []).map((field, fieldIdx) => {
            const answered = answers.find((a) => a.column === field.column);
            return (
              <div 
                key={field.column} 
                className={`border rounded-lg p-4 transition-all ${
                  answered 
                    ? 'border-green-500 bg-green-50' 
                    : 'border-slate-200 bg-white'
                }`}
              >
                <div className="flex items-start justify-between">
                  <p className="font-semibold text-ink-800">{field.question || field.column}</p>
                  {answered && (
                    <span className="text-green-600 text-sm font-medium">✓ Selected</span>
                  )}
                </div>
                {field.suggested_options?.length ? (
                  <div className="flex flex-wrap gap-2 mt-3">
                    {field.suggested_options.map((opt) => {
                      const selected = isSelected(field, opt);
                      return (
                        <button
                          key={String(opt)}
                          className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                            selected
                              ? 'bg-green-600 text-white ring-2 ring-green-400 ring-offset-2'
                              : 'bg-ink-900 text-white hover:bg-ink-700'
                          }`}
                          onClick={() => handleAnswer(field, opt)}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <input
                    type="text"
                    onChange={(e) => handleFreeText(field, e)}
                    className="mt-2 w-full border border-slate-200 rounded-lg px-3 py-2"
                    placeholder="Type your answer"
                  />
                )}
              </div>
            );
          })}
        </div>

        <div className="flex justify-end gap-2">
          <button
            onClick={onCancel}
            className="px-4 py-2 rounded-lg border border-slate-200 text-ink-700"
          >
            Cancel
          </button>
          <button
            onClick={() => onSubmit(answers)}
            disabled={!ready}
            className="px-4 py-2 rounded-lg bg-accent-500 text-ink-900 font-semibold disabled:opacity-50"
          >
            Continue
          </button>
        </div>
      </div>
    </div>
  );
}
