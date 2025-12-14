import { NavLink } from "react-router-dom";

const linkBase =
  "px-4 py-2 rounded-full text-sm font-semibold transition-colors duration-200";

export default function Navbar({ theme = "light", onToggleTheme }) {
  const linkClasses = ({ isActive }) =>
    `${linkBase} ${
      isActive
        ? "bg-ink-900 text-white shadow-lg shadow-indigo-200 dark:bg-white dark:text-slate-900"
        : "text-ink-700 dark:text-slate-200 hover:bg-white/70 dark:hover:bg-slate-800/80 border border-transparent hover:border-slate-200 dark:hover:border-slate-700"
    }`;

  return (
    <nav className="sticky top-0 z-20 bg-white/80 dark:bg-slate-900/80 backdrop-blur border-b border-slate-200/60 dark:border-slate-800/80 transition-colors duration-200">
      <div className="max-w-7xl mx-auto px-6 py-3 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-indigo-500 to-emerald-400 flex items-center justify-center text-white font-black text-lg shadow-md">
            CB
          </div>
          <div>
            <p className="text-sm uppercase tracking-[0.2em] text-ink-300 dark:text-slate-400">LLM-powered</p>
            <p className="text-lg font-bold text-ink-900 dark:text-white leading-tight">Cohort Builder</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <NavLink to="/" className={linkClasses} end>
            Home
          </NavLink>
          <NavLink to="/docs" className={linkClasses}>
            Docs
          </NavLink>
          <button
            type="button"
            onClick={onToggleTheme}
            className="ml-1 inline-flex items-center gap-2 px-3 py-2 rounded-full border border-slate-200 dark:border-slate-700 bg-white/80 dark:bg-slate-800 text-sm font-semibold text-ink-700 dark:text-slate-100 shadow-sm hover:border-indigo-200 dark:hover:border-indigo-400 transition-all duration-200"
            aria-label="Toggle theme"
          >
            <span className="h-5 w-5 inline-flex items-center justify-center rounded-full bg-indigo-100 dark:bg-amber-100 text-indigo-700 dark:text-amber-700 text-xs">
              {theme === "dark" ? "☀️" : "🌙"}
            </span>
            <span className="hidden sm:inline">{theme === "dark" ? "Light" : "Dark"}</span>
          </button>
        </div>
      </div>
    </nav>
  );
}
