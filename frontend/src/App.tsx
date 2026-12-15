import { useEffect, useState } from "react";
import { createStrategy, listStrategies } from "./api";
import type { Strategy } from "./api";
import {
  AccessScreen,
  BudgetScreen,
  ForecastScreen,
  ProjectsScreen,
  ReportsScreen,
  StrategyScreen,
  TrackingScreen,
} from "./screens";

const TABS = [
  ["strategy", "Стратегия и цели"],
  ["projects", "Проекты"],
  ["budget", "Бюджет"],
  ["tracking", "Слежение"],
  ["forecast", "Прогноз"],
  ["reports", "Отчёты"],
  ["access", "Доступ"],
] as const;

type Tab = (typeof TABS)[number][0];

export default function App() {
  const [tab, setTab] = useState<Tab>("strategy");
  const [strategies, setStrategies] = useState<Strategy[]>([]);
  const [sid, setSid] = useState<number | null>(null);
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    listStrategies()
      .then((list) => {
        setStrategies(list);
        if (list.length) setSid(list[0].id);
      })
      .catch((e: unknown) => setError(e instanceof Error ? e.message : String(e)));
  }, []);

  const onCreate = async () => {
    if (!name.trim()) return;
    try {
      const created = await createStrategy(name.trim());
      setStrategies((list) => [...list, created]);
      setSid(created.id);
      setName("");
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  };

  return (
    <div className="flex min-h-screen">
      <aside className="no-print w-60 shrink-0 border-r border-slate-200 p-4">
        <div className="mb-6 px-3 text-sm font-semibold leading-5">
          Маркетинговая
          <br />
          стратегия
        </div>
        <nav className="space-y-1">
          {TABS.map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              aria-current={tab === id ? "page" : undefined}
              className={`block w-full rounded-lg px-3 py-2 text-left text-sm ${
                tab === id ? "bg-indigo-50 font-medium text-indigo-950" : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              {label}
            </button>
          ))}
        </nav>
        {strategies.length > 1 && (
          <select
            className="mt-6 w-full rounded-lg border border-slate-300 bg-white px-2 py-2 text-sm"
            value={sid ?? ""}
            onChange={(e) => setSid(Number(e.target.value))}
            aria-label="Стратегия"
          >
            {strategies.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>
        )}
        <details className="mt-4 px-1 text-sm text-slate-500">
          <summary className="cursor-pointer">Новая стратегия</summary>
          <div className="mt-2 flex flex-col gap-2">
            <input
              className="rounded-lg border border-slate-300 px-2 py-1.5 text-sm text-slate-900"
              placeholder="Название"
              value={name}
              onChange={(e) => setName(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && void onCreate()}
            />
            <button type="button" className="rounded-lg border border-slate-300 px-2 py-1.5 text-sm" onClick={() => void onCreate()}>
              Создать
            </button>
          </div>
        </details>
      </aside>
      <main className="min-w-0 flex-1 p-6 md:p-8">
        {error && <div className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-800">{error}</div>}
        {sid === null ? (
          <p className="text-slate-500">Создайте стратегию в меню слева.</p>
        ) : (
          <>
            {tab === "strategy" && <StrategyScreen key={sid} sid={sid} />}
            {tab === "projects" && <ProjectsScreen key={sid} sid={sid} />}
            {tab === "budget" && <BudgetScreen key={sid} sid={sid} />}
            {tab === "tracking" && <TrackingScreen key={sid} sid={sid} />}
            {tab === "forecast" && <ForecastScreen key={sid} sid={sid} />}
            {tab === "reports" && <ReportsScreen key={sid} sid={sid} />}
            {tab === "access" && <AccessScreen />}
          </>
        )}
      </main>
    </div>
  );
}
