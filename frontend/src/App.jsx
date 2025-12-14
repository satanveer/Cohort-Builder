import { useEffect, useMemo, useState } from "react";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import Navbar from "./components/Navbar.jsx";
import CohortBuilderPage from "./pages/CohortBuilderPage.jsx";
import DocsPage from "./pages/DocsPage.jsx";

export default function App() {
  const location = useLocation();

  const getInitialTheme = () => {
    if (typeof window === "undefined") return "light";
    const saved = localStorage.getItem("theme");
    if (saved === "dark" || saved === "light") return saved;
    return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  };

  const [theme, setTheme] = useState("light");

  useEffect(() => {
    setTheme(getInitialTheme());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const applyTheme = (nextTheme) => {
    const root = document.documentElement;
    const body = document.body;
    root.classList.toggle("dark", nextTheme === "dark");
    body.classList.toggle("dark", nextTheme === "dark");
    root.dataset.theme = nextTheme;
    localStorage.setItem("theme", nextTheme);
  };

  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  const toggleTheme = () => setTheme((t) => (t === "dark" ? "light" : "dark"));

  const gradientDecor = useMemo(
    () => (
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute -top-32 -left-24 h-80 w-80 bg-indigo-200/30 dark:bg-indigo-500/20 blur-3xl" />
        <div className="absolute top-10 right-0 h-72 w-72 bg-emerald-200/40 dark:bg-emerald-500/20 blur-3xl" />
      </div>
    ),
    []
  );

  return (
    <div className="min-h-screen bg-slate-50 text-ink-900 dark:bg-slate-900 dark:text-slate-100 relative transition-colors duration-200">
      {gradientDecor}
      <Navbar theme={theme} onToggleTheme={toggleTheme} />
      <main className="relative animate-fade-slide">
        <Routes location={location} key={location.pathname}>
          <Route path="/" element={<CohortBuilderPage />} />
          <Route path="/docs" element={<DocsPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </div>
  );
}
