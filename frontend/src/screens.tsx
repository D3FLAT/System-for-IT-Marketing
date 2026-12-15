import { useEffect, useState, type ReactNode } from "react";
import {
  addProject,
  createUser,
  downloadReport,
  getBudget,
  getPlan,
  getReport,
  getTracking,
  listPortfolio,
  listUsers,
  runForecast,
  saveLimits,
  savePlan,
  selectProjects,
  updateUser,
  uploadFile,
} from "./api";
import type {
  AppUser,
  Budget,
  Forecast,
  Goal,
  GoalDraft,
  KpiTracking,
  Plan,
  PortfolioProject,
  Report,
  Status,
  Tracking,
  Variant,
} from "./api";

const money = (n: number) => `${n.toLocaleString("ru-RU", { maximumFractionDigits: 0 })} ₽`;
const num = (n: number | null | undefined) =>
  n === null || n === undefined ? "—" : n.toLocaleString("ru-RU", { maximumFractionDigits: 2 });

function Primary({ children, onClick, disabled }: { children: string; onClick?: () => void; disabled?: boolean }) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
    >
      {children}
    </button>
  );
}
function Ghost({ children, onClick }: { children: string; onClick?: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="rounded-lg border border-indigo-200 bg-white px-4 py-2 text-sm font-medium text-indigo-700 hover:bg-indigo-50"
    >
      {children}
    </button>
  );
}
function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <section className={`rounded-xl border border-slate-200 bg-white p-4 ${className}`}>{children}</section>;
}
function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  return (
    <div className="fixed inset-0 z-20 flex items-center justify-center bg-slate-900/30 p-4" onMouseDown={onClose}>
      <div className="max-h-[90vh] w-full max-w-md overflow-auto rounded-xl bg-white p-5 shadow-lg" onMouseDown={(e) => e.stopPropagation()}>
        <h2 className="mb-4 text-lg font-semibold">{title}</h2>
        {children}
      </div>
    </div>
  );
}
function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="mb-3 block text-sm">
      <span className="mb-1 block text-slate-600">{label}</span>
      {children}
    </label>
  );
}
const inputCls = "w-full rounded-lg border border-slate-300 px-3 py-2 text-sm";

function useError() {
  const [error, setError] = useState<string | null>(null);
  const fail = (e: unknown) => setError(e instanceof Error ? e.message : String(e));
  return { error, setError, fail };
}

function Banner({ text }: { text: string | null }) {
  if (!text) return null;
  return <div className="mb-4 whitespace-pre-line rounded-lg bg-red-50 p-3 text-sm text-red-800">{text}</div>;
}

function SwotCard({ title, items, onChange }: { title: string; items: string[]; onChange: (next: string[]) => void }) {
  const [draft, setDraft] = useState("");
  const add = () => {
    const text = draft.trim();
    if (!text) return;
    onChange([...items, text]);
    setDraft("");
  };
  return (
    <Card>
      <h3 className="font-semibold">{title}</h3>
      <ul className="mt-3 space-y-2 text-sm">
        {items.map((item, index) => (
          <li key={`${item}-${index}`} className="flex items-start gap-2">
            <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-slate-400" />
            <span className="flex-1">{item}</span>
            <button type="button" className="text-slate-400 hover:text-slate-700" onClick={() => onChange(items.filter((_, i) => i !== index))} aria-label="Удалить">
              ×
            </button>
          </li>
        ))}
      </ul>
      <div className="mt-3 flex gap-2">
        <input className={inputCls} value={draft} placeholder="Добавить пункт" onChange={(e) => setDraft(e.target.value)} onKeyDown={(e) => e.key === "Enter" && add()} />
        <button type="button" className="rounded-lg border border-slate-300 px-3 text-sm" onClick={add}>
          ОК
        </button>
      </div>
    </Card>
  );
}

export function StrategyScreen({ sid }: { sid: number }) {
  const { error, setError, fail } = useError();
  const [plan, setPlan] = useState<Plan | null>(null);
  const [goals, setGoals] = useState<GoalDraft[]>([]);

  const load = () => {
    getPlan(sid).then((data) => {
      setPlan(data);
      setGoals(data.goals);
      setError(null);
    }).catch(fail);
  };
  useEffect(() => { load(); }, [sid]);

  if (!plan) return <Banner text={error ?? "Загрузка…"} />;

  const save = async () => {
    try {
      const saved = await savePlan(sid, {
        strengths: plan.strengths,
        weaknesses: plan.weaknesses,
        opportunities: plan.opportunities,
        threats: plan.threats,
        goals: goals.filter((goal) => goal.name.trim()),
      });
      setPlan(saved);
      setGoals(saved.goals);
      setError(null);
    } catch (e) {
      fail(e);
    }
  };

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">Стратегия и цели</h1>
        <div className="flex gap-2">
          <Ghost onClick={load}>Отменить</Ghost>
          <Primary onClick={() => void save()}>Сохранить</Primary>
        </div>
      </div>
      <Banner text={error} />
      <div className="grid gap-4 md:grid-cols-2">
        <SwotCard title="Сильные стороны" items={plan.strengths} onChange={(strengths) => setPlan({ ...plan, strengths })} />
        <SwotCard title="Слабые стороны" items={plan.weaknesses} onChange={(weaknesses) => setPlan({ ...plan, weaknesses })} />
        <SwotCard title="Возможности" items={plan.opportunities} onChange={(opportunities) => setPlan({ ...plan, opportunities })} />
        <SwotCard title="Угрозы" items={plan.threats} onChange={(threats) => setPlan({ ...plan, threats })} />
      </div>
      <Card className="mt-4">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="font-semibold">Цели стратегии</h3>
          <button
            type="button"
            className="text-sm text-indigo-700"
            onClick={() => setGoals([...goals, { name: "", target: "", deadline: "" }])}
          >
            Добавить цель
          </button>
        </div>
        <table className="w-full text-sm">
          <thead className="text-left text-slate-500">
            <tr>
              <th className="pb-2 font-medium">Цель</th>
              <th className="pb-2 font-medium">Желаемый результат</th>
              <th className="pb-2 font-medium">Срок</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {goals.map((goal, index) => (
              <tr key={goal.id ?? `new-${index}`} className="border-t border-slate-100">
                {(["name", "target", "deadline"] as const).map((key) => (
                  <td key={key} className="py-2 pr-3">
                    <input
                      className={inputCls}
                      value={goal[key]}
                      onChange={(e) => setGoals(goals.map((row, i) => (i === index ? { ...row, [key]: e.target.value } : row)))}
                    />
                  </td>
                ))}
                <td>
                  <button type="button" className="text-slate-400" onClick={() => setGoals(goals.filter((_, i) => i !== index))} aria-label="Удалить цель">
                    ×
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  );
}

const BAND: Record<PortfolioProject["band"], { label: string; cls: string }> = {
  high: { label: "Высокая", cls: "bg-emerald-100 text-emerald-800" },
  medium: { label: "Средняя", cls: "bg-amber-100 text-amber-800" },
  low: { label: "Низкая", cls: "bg-red-100 text-red-700" },
};
const PRIORITY: Record<PortfolioProject["priority"], string> = { high: "Высокий", normal: "Обычный", none: "—" };
const DECISION: Record<PortfolioProject["decision"], { label: string; cls: string }> = {
  accepted: { label: "Принят", cls: "bg-emerald-100 text-emerald-800" },
  deferred: { label: "Отложен: не хватает ресурсов", cls: "bg-amber-100 text-amber-800" },
  rejected: { label: "Отклонён", cls: "bg-red-100 text-red-700" },
  pending: { label: "Не отобран", cls: "bg-slate-100 text-slate-600" },
};

export function ProjectsScreen({ sid }: { sid: number }) {
  const { error, fail } = useError();
  const [projects, setProjects] = useState<PortfolioProject[]>([]);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: "", ap: "0.55", money: "", people: "", duration: "", goal_ids: [] as number[] });

  const load = () => {
    Promise.all([listPortfolio(sid), getPlan(sid)]).then(([rows, plan]) => {
      setProjects(rows);
      setGoals(plan.goals);
    }).catch(fail);
  };
  useEffect(() => { load(); }, [sid]);

  const create = async () => {
    if (!form.name.trim()) return;
    try {
      await addProject(sid, {
        name: form.name.trim(),
        ap: Number(form.ap),
        money: Number(form.money || 0),
        people: Number(form.people || 0),
        duration: Number(form.duration || 0),
        goal_ids: form.goal_ids,
      });
      setOpen(false);
      setForm({ name: "", ap: "0.55", money: "", people: "", duration: "", goal_ids: [] });
      load();
    } catch (e) {
      fail(e);
    }
  };

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">Проекты</h1>
        <div className="flex gap-2">
          <Ghost onClick={() => selectProjects(sid).then(setProjects).catch(fail)}>Отобрать лучшие</Ghost>
          <Primary onClick={() => setOpen(true)}>Добавить проект</Primary>
        </div>
      </div>
      <Banner text={error} />
      <Card>
        <table className="w-full text-sm">
          <thead className="text-left text-slate-500">
            <tr>
              <th className="pb-2 font-medium">Проект</th>
              <th className="pb-2 font-medium">Оценка эффективности</th>
              <th className="pb-2 font-medium">Приоритет</th>
              <th className="pb-2 font-medium">Нужно ресурсов</th>
              <th className="pb-2 font-medium">Решение</th>
            </tr>
          </thead>
          <tbody>
            {projects.length === 0 && (
              <tr>
                <td colSpan={5} className="py-6 text-center text-slate-500">Добавьте проект и нажмите «Отобрать лучшие».</td>
              </tr>
            )}
            {projects.map((project) => (
              <tr key={project.id} className="border-t border-slate-100">
                <td className="py-3 pr-3">{project.name}</td>
                <td className="py-3"><span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${BAND[project.band].cls}`}>{BAND[project.band].label}</span></td>
                <td className="py-3">{PRIORITY[project.priority]}</td>
                <td className="py-3">{money(project.money)}</td>
                <td className="py-3"><span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${DECISION[project.decision].cls}`}>{DECISION[project.decision].label}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
      <p className="mt-4 text-sm text-slate-500">
        Проекты с оценкой ниже 0,4 отсеиваются. Остальные ранжируются по синергии общих целей и принимаются, пока хватает денег, людей и времени.
      </p>
      {open && (
        <Modal title="Новый проект" onClose={() => setOpen(false)}>
          <Field label="Название"><input className={inputCls} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
          <Field label="Оценка AP, от 0 до 1">
            <input className={inputCls} type="number" min={0} max={1} step={0.05} value={form.ap} onChange={(e) => setForm({ ...form, ap: e.target.value })} />
          </Field>
          <p className="mb-3 text-xs text-slate-500">0,7 и выше — высокая, от 0,4 — средняя, ниже — низкая.</p>
          <Field label="Деньги, ₽"><input className={inputCls} type="number" min={0} value={form.money} onChange={(e) => setForm({ ...form, money: e.target.value })} /></Field>
          <Field label="Люди"><input className={inputCls} type="number" min={0} value={form.people} onChange={(e) => setForm({ ...form, people: e.target.value })} /></Field>
          <Field label="Срок, дни"><input className={inputCls} type="number" min={0} value={form.duration} onChange={(e) => setForm({ ...form, duration: e.target.value })} /></Field>
          {goals.length > 0 && (
            <div className="mb-4 text-sm">
              <div className="mb-1 text-slate-600">Стратегические цели</div>
              {goals.map((goal) => (
                <label key={goal.id} className="mt-1 flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={form.goal_ids.includes(goal.id)}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        goal_ids: e.target.checked ? [...form.goal_ids, goal.id] : form.goal_ids.filter((id) => id !== goal.id),
                      })
                    }
                  />
                  {goal.name}
                </label>
              ))}
            </div>
          )}
          <Primary onClick={() => void create()}>Добавить</Primary>
        </Modal>
      )}
    </div>
  );
}

function Meter({ title, used, limit, format }: { title: string; used: number; limit: number; format: (n: number) => string }) {
  const width = limit > 0 ? Math.min(100, (used / limit) * 100) : 0;
  return (
    <Card>
      <h3 className="font-semibold">{title}</h3>
      <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-200">
        <div className="h-full rounded-full bg-indigo-600" style={{ width: `${width}%` }} />
      </div>
      <p className="mt-2 text-sm text-slate-500">
        {limit > 0 ? `Использовано: ${format(used)} из ${format(limit)}` : "Лимит не задан"}
      </p>
    </Card>
  );
}

export function BudgetScreen({ sid }: { sid: number }) {
  const { error, fail } = useError();
  const [budget, setBudget] = useState<Budget | null>(null);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ money_limit: "", people_limit: "", time_limit: "" });

  const load = () => getBudget(sid).then(setBudget).catch(fail);
  useEffect(() => { load(); }, [sid]);
  if (!budget) return <Banner text={error ?? "Загрузка…"} />;

  const save = async () => {
    try {
      setBudget(await saveLimits(sid, {
        money_limit: Number(form.money_limit || 0),
        people_limit: Number(form.people_limit || 0),
        time_limit: Number(form.time_limit || 0),
      }));
      setOpen(false);
    } catch (e) {
      fail(e);
    }
  };

  return (
    <div>
      <div className="mb-6 flex items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">Бюджет</h1>
        <Primary onClick={() => {
          setForm({
            money_limit: String(budget.money_limit),
            people_limit: String(budget.people_limit),
            time_limit: String(budget.time_limit),
          });
          setOpen(true);
        }}>Изменить пределы</Primary>
      </div>
      <Banner text={error} />
      <div className="grid gap-4 md:grid-cols-3">
        <Meter title="Деньги" used={budget.money_used} limit={budget.money_limit} format={money} />
        <Meter title="Люди" used={budget.people_used} limit={budget.people_limit} format={(n) => num(n)} />
        <Meter title="Время" used={budget.time_used} limit={budget.time_limit} format={(n) => `${num(n)} дн.`} />
      </div>
      <Card className="mt-4">
        <h3 className="mb-3 font-semibold">Распределение по проектам</h3>
        <table className="w-full text-sm">
          <thead className="text-left text-slate-500">
            <tr>
              <th className="pb-2 font-medium">Проект</th>
              <th className="pb-2 font-medium">Деньги</th>
              <th className="pb-2 font-medium">Люди</th>
              <th className="pb-2 font-medium">Срок</th>
            </tr>
          </thead>
          <tbody>
            {budget.rows.length === 0 && (
              <tr><td colSpan={4} className="py-6 text-center text-slate-500">Нет принятых проектов. Отберите их на вкладке «Проекты».</td></tr>
            )}
            {budget.rows.map((row) => (
              <tr key={row.name} className="border-t border-slate-100">
                <td className="py-3">{row.name}</td>
                <td className="py-3">{money(row.money)}</td>
                <td className="py-3">{num(row.people)}</td>
                <td className="py-3">{num(row.duration)} дн.</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
      {open && (
        <Modal title="Пределы ресурсов" onClose={() => setOpen(false)}>
          <Field label="Деньги, ₽"><input className={inputCls} type="number" min={0} value={form.money_limit} onChange={(e) => setForm({ ...form, money_limit: e.target.value })} /></Field>
          <Field label="Люди"><input className={inputCls} type="number" min={0} value={form.people_limit} onChange={(e) => setForm({ ...form, people_limit: e.target.value })} /></Field>
          <Field label="Время, дни"><input className={inputCls} type="number" min={0} value={form.time_limit} onChange={(e) => setForm({ ...form, time_limit: e.target.value })} /></Field>
          <p className="mb-3 text-xs text-slate-500">Ноль означает, что лимит не задан. После сохранения проекты отбираются заново.</p>
          <Primary onClick={() => void save()}>Сохранить</Primary>
        </Modal>
      )}
    </div>
  );
}

const STATUS: Record<Status, { label: string; cls: string }> = {
  on_track: { label: "В норме", cls: "bg-emerald-100 text-emerald-800" },
  at_risk: { label: "Риск", cls: "bg-amber-100 text-amber-800" },
  off_track: { label: "Отставание", cls: "bg-red-100 text-red-800" },
  no_data: { label: "Нет данных", cls: "bg-slate-100 text-slate-600" },
};

function Chart({ kpi }: { kpi: KpiTracking }) {
  const W = 600, H = 220, L = 44, R = 10, T = 10, B = 28;
  const max = Math.max(1e-9, ...kpi.periods.flatMap((p) => [p.plan, p.fact ?? 0]));
  const group = (W - L - R) / Math.max(1, kpi.periods.length);
  const bw = Math.min(28, group / 3);
  const y = (v: number) => T + (H - T - B) * (1 - Math.max(0, v) / max);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={`План и факт: ${kpi.name}`}>
      <line x1={L} y1={y(0)} x2={W - R} y2={y(0)} stroke="#cbd5e1" />
      {kpi.periods.map((p, i) => {
        const cx = L + i * group + group / 2;
        return (
          <g key={p.period}>
            <rect x={cx - bw - 1} y={y(p.plan)} width={bw} height={y(0) - y(p.plan)} fill="#cbd5e1" />
            {p.fact !== null && <rect x={cx + 1} y={y(p.fact)} width={bw} height={y(0) - y(p.fact)} fill="#4f46e5" />}
            <text x={cx} y={H - 10} textAnchor="middle" fontSize="11" fill="#475569">{p.period}</text>
          </g>
        );
      })}
    </svg>
  );
}

export function TrackingScreen({ sid }: { sid: number }) {
  const { error, setError, fail } = useError();
  const [tracking, setTracking] = useState<Tracking | null>(null);
  const [kpiId, setKpiId] = useState<number | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  const load = () => getTracking(sid).then((data) => {
    setTracking(data);
    setKpiId((current) => (data.kpis.some((kpi) => kpi.kpi_id === current) ? current : (data.kpis[0]?.kpi_id ?? null)));
  }).catch(fail);
  useEffect(() => { load(); }, [sid]);

  const onFile = async (file?: File) => {
    if (!file) return;
    try {
      const result = await uploadFile(sid, file);
      setMsg(`Загружено: новых показателей ${result.kpis_created}, добавлено измерений ${result.measurements_created}, обновлено ${result.measurements_updated}`);
      setError(null);
      load();
    } catch (e) {
      setMsg(null);
      fail(e);
    }
  };

  const kpis = tracking?.kpis ?? [];
  const selected = kpis.find((kpi) => kpi.kpi_id === kpiId) ?? null;
  const count = (status: Status) => kpis.filter((kpi) => kpi.status === status).length;

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Слежение</h1>
          <p className="text-sm text-slate-500">План и факт по показателям</p>
        </div>
        <label className="cursor-pointer rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700">
          Загрузить файл
          <input type="file" accept=".csv,.xlsx" className="hidden" onChange={(e) => { void onFile(e.target.files?.[0]); e.target.value = ""; }} />
        </label>
      </div>
      <Banner text={error} />
      {msg && <div className="mb-4 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">{msg}</div>}
      <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {(["on_track", "at_risk", "off_track", "no_data"] as Status[]).map((status) => (
          <Card key={status}>
            <div className="text-3xl font-semibold">{count(status)}</div>
            <div className="mt-1"><span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${STATUS[status].cls}`}>{STATUS[status].label}</span></div>
          </Card>
        ))}
      </div>
      <Card>
        <table className="w-full text-sm">
          <thead className="text-left text-slate-500">
            <tr>
              <th className="pb-2 font-medium">Показатель</th>
              <th className="pb-2 font-medium">Статус</th>
              <th className="pb-2 text-right font-medium">План</th>
              <th className="pb-2 text-right font-medium">Факт</th>
              <th className="pb-2 text-right font-medium">Выполнение</th>
            </tr>
          </thead>
          <tbody>
            {kpis.length === 0 && (
              <tr><td colSpan={5} className="py-6 text-center text-slate-500">Загрузите CSV или XLSX с планом и фактом.</td></tr>
            )}
            {kpis.map((kpi) => {
              const last = [...kpi.periods].reverse().find((period) => period.fact !== null);
              return (
                <tr key={kpi.kpi_id} onClick={() => setKpiId(kpi.kpi_id)} className={`cursor-pointer border-t border-slate-100 hover:bg-slate-50 ${kpi.kpi_id === kpiId ? "bg-indigo-50" : ""}`}>
                  <td className="py-3">{kpi.name}</td>
                  <td className="py-3"><span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${STATUS[kpi.status].cls}`}>{STATUS[kpi.status].label}</span></td>
                  <td className="py-3 text-right">{num(last?.plan)}</td>
                  <td className="py-3 text-right">{num(last?.fact)}</td>
                  <td className="py-3 text-right">{last?.completion_pct != null ? `${num(last.completion_pct)}%` : "—"}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </Card>
      {selected && (
        <Card className="mt-4">
          <h2 className="mb-2 font-medium">{selected.name}: план и факт</h2>
          <Chart kpi={selected} />
        </Card>
      )}
    </div>
  );
}

const LEVEL: Record<Variant["level"], { label: string; cls: string }> = {
  low: { label: "Низкий", cls: "bg-emerald-100 text-emerald-800" },
  medium: { label: "Средний", cls: "bg-amber-100 text-amber-800" },
  high: { label: "Высокий", cls: "bg-red-100 text-red-700" },
};

export function ForecastScreen({ sid }: { sid: number }) {
  const { error, fail } = useError();
  const [budget, setBudget] = useState("");
  const [pool, setPool] = useState("screened");
  const [runs, setRuns] = useState("200");
  const [result, setResult] = useState<Forecast | null>(null);

  useEffect(() => {
    getBudget(sid).then((data) => setBudget(String(data.money_limit || ""))).catch(fail);
  }, [sid]);

  const calculate = async () => {
    try {
      setResult(await runForecast(sid, { budget: Number(budget || 0), pool, runs: Number(runs || 1) }));
    } catch (e) {
      fail(e);
    }
  };
  const max = Math.max(1, ...(result?.variants.map((variant) => variant.expected) ?? [1]));

  return (
    <div>
      <h1 className="mb-6 text-2xl font-semibold">Прогноз</h1>
      <Banner text={error} />
      <div className="grid gap-4 lg:grid-cols-4">
        <Card>
          <h3 className="mb-3 font-semibold">Условия расчёта</h3>
          <Field label="Бюджет">
            <input className={inputCls} type="number" min={0} value={budget} onChange={(e) => setBudget(e.target.value)} />
          </Field>
          <Field label="Набор проектов">
            <select className={inputCls} value={pool} onChange={(e) => setPool(e.target.value)}>
              <option value="screened">Все, прошедшие отсев</option>
              <option value="accepted">Только со статусом «Принят»</option>
              <option value="high">Только с высокой оценкой</option>
            </select>
          </Field>
          <Field label="Число прогонов">
            <input className={inputCls} type="number" min={1} max={5000} value={runs} onChange={(e) => setRuns(e.target.value)} />
          </Field>
          <button type="button" className="w-full rounded-lg bg-indigo-600 py-2 text-sm font-medium text-white hover:bg-indigo-700" onClick={() => void calculate()}>
            Рассчитать варианты
          </button>
          <p className="mt-3 text-xs text-slate-500">
            Риск — вероятность неуспеха хотя бы одного проекта. Ожидаемый результат — средний успех по прогонам: проект приносит свой бюджет с вероятностью, равной AP.
          </p>
        </Card>
        {(result?.variants ?? []).map((variant) => (
          <Card key={variant.code}>
            <h3 className="font-semibold">{variant.title}</h3>
            <p className="mt-1 text-sm text-slate-500">{variant.note}</p>
            <p className="mt-4 text-sm">Ожидаемый результат</p>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-200">
              <div className="h-full rounded-full bg-indigo-600" style={{ width: `${(variant.expected / max) * 100}%` }} />
            </div>
            <p className="mt-1 text-sm">{money(variant.expected)}</p>
            <p className="mt-4 text-sm">Риск</p>
            <span className={`mt-1 inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${LEVEL[variant.level].cls}`}>
              {LEVEL[variant.level].label}
            </span>
            <p className="mt-1 text-xs text-slate-500">{Math.round(variant.risk * 100)}%</p>
            <p className="mt-3 text-xs text-slate-600">{variant.project_names.join(", ") || "Нет проектов"}</p>
          </Card>
        ))}
      </div>
    </div>
  );
}

const REPORTS = [
  ["summary", "Итоги по стратегии"],
  ["kpis", "Выполнение плана по показателям"],
  ["budget", "Проекты и бюджет"],
  ["forecast", "Сравнение вариантов"],
] as const;

export function ReportsScreen({ sid }: { sid: number }) {
  const { error, fail } = useError();
  const [report, setReport] = useState<Report | null>(null);
  const [kind, setKind] = useState<(typeof REPORTS)[number][0]>("summary");

  useEffect(() => {
    getReport(sid).then(setReport).catch(fail);
  }, [sid]);
  if (!report) return <Banner text={error ?? "Загрузка…"} />;

  return (
    <div>
      <div className="no-print mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">Отчёты</h1>
        <div className="flex gap-2">
          <Ghost onClick={() => window.print()}>Сохранить в PDF</Ghost>
          <Primary onClick={() => downloadReport(sid).catch(fail)}>Сохранить в Excel</Primary>
        </div>
      </div>
      <Banner text={error} />
      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="no-print">
          <h3 className="mb-3 font-semibold">Доступные отчёты</h3>
          <ul className="space-y-2 text-sm">
            {REPORTS.map(([id, label]) => (
              <li key={id}>
                <button type="button" className={`underline ${kind === id ? "text-indigo-800" : "text-indigo-600"}`} onClick={() => setKind(id)}>
                  {label}
                </button>
              </li>
            ))}
          </ul>
        </Card>
        <Card>
          {kind === "summary" && (
            <>
              <h3 className="font-semibold">Итоги по стратегии</h3>
              <p className="mt-2 text-sm text-slate-500">Период: {report.period}</p>
              <ul className="mt-3 list-disc space-y-1 pl-5 text-sm">
                <li>Показателей в норме: {report.on_track}</li>
                <li>Показателей с риском отставания: {report.at_risk}</li>
                <li>Показателей с отставанием: {report.off_track}</li>
              </ul>
              <p className="mt-4 text-sm">Выводы и рекомендации: {report.conclusion}</p>
            </>
          )}
          {kind === "kpis" && (
            <>
              <h3 className="mb-3 font-semibold">Выполнение плана по показателям</h3>
              <KpiTable report={report} />
            </>
          )}
          {kind === "budget" && (
            <>
              <h3 className="mb-3 font-semibold">Проекты и бюджет</h3>
              <p className="mb-2 text-sm text-slate-500">
                Деньги {money(report.budget.money_used)} из {money(report.budget.money_limit)}, люди {num(report.budget.people_used)} из {num(report.budget.people_limit)}
              </p>
              <ul className="space-y-1 text-sm">
                {report.projects.map((project) => (
                  <li key={project.id}>{project.name}: {DECISION[project.decision].label}, {money(project.money)}</li>
                ))}
              </ul>
            </>
          )}
          {kind === "forecast" && (
            <>
              <h3 className="mb-3 font-semibold">Сравнение вариантов</h3>
              <ul className="space-y-2 text-sm">
                {report.forecast.variants.map((variant) => (
                  <li key={variant.code}>
                    {variant.title} ({variant.note}): {money(variant.expected)}, риск {LEVEL[variant.level].label.toLowerCase()}
                  </li>
                ))}
              </ul>
            </>
          )}
        </Card>
      </div>
    </div>
  );
}

function KpiTable({ report }: { report: Report }) {
  if (report.kpis.length === 0) return <p className="text-sm text-slate-500">Показатели ещё не загружены.</p>;
  return (
    <table className="w-full text-sm">
      <thead className="text-left text-slate-500">
        <tr>
          <th className="pb-2 font-medium">Показатель</th>
          <th className="pb-2 font-medium">Статус</th>
          <th className="pb-2 text-right font-medium">Выполнение</th>
        </tr>
      </thead>
      <tbody>
        {report.kpis.map((kpi) => (
          <tr key={kpi.name} className="border-t border-slate-100">
            <td className="py-2">{kpi.name}</td>
            <td className="py-2">{STATUS[kpi.status].label}</td>
            <td className="py-2 text-right">{kpi.completion_pct != null ? `${num(kpi.completion_pct)}%` : "—"}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

const ROLE: Record<AppUser["role"], string> = { manager: "Менеджер", admin: "Администратор" };

export function AccessScreen() {
  const { error, fail } = useError();
  const [users, setUsers] = useState<AppUser[]>([]);
  const [edit, setEdit] = useState<AppUser | null>(null);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({ email: "", role: "manager", active: true });

  const load = () => listUsers().then(setUsers).catch(fail);
  useEffect(() => { load(); }, []);

  const save = async () => {
    try {
      if (edit) await updateUser(edit.id, form);
      else await createUser(form);
      setEdit(null);
      setCreating(false);
      load();
    } catch (e) {
      fail(e);
    }
  };

  return (
    <div>
      <div className="mb-6 flex items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">Доступ</h1>
        <Primary onClick={() => { setForm({ email: "", role: "manager", active: true }); setCreating(true); }}>Добавить пользователя</Primary>
      </div>
      <Banner text={error} />
      <Card>
        <table className="w-full text-sm">
          <thead className="text-left text-slate-500">
            <tr>
              <th className="pb-2 font-medium">Пользователь</th>
              <th className="pb-2 font-medium">Роль</th>
              <th className="pb-2 font-medium">Статус</th>
              <th className="pb-2 font-medium">Действие</th>
            </tr>
          </thead>
          <tbody>
            {users.map((user) => (
              <tr key={user.id} className="border-t border-slate-100">
                <td className="py-3">{user.email}</td>
                <td className="py-3"><span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs">{ROLE[user.role]}</span></td>
                <td className="py-3">
                  <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${user.active ? "bg-emerald-100 text-emerald-800" : "bg-red-100 text-red-700"}`}>
                    {user.active ? "Активен" : "Заблокирован"}
                  </span>
                </td>
                <td className="py-3">
                  <button
                    type="button"
                    className="rounded-lg border border-indigo-200 px-3 py-1 text-indigo-700"
                    onClick={() => { setEdit(user); setForm({ email: user.email, role: user.role, active: user.active }); }}
                  >
                    Изменить
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
      {(edit || creating) && (
        <Modal title={edit ? "Изменить пользователя" : "Новый пользователь"} onClose={() => { setEdit(null); setCreating(false); }}>
          <Field label="Адрес">
            <input className={inputCls} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          </Field>
          <Field label="Роль">
            <select className={inputCls} value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
              <option value="manager">Менеджер</option>
              <option value="admin">Администратор</option>
            </select>
          </Field>
          <Field label="Статус">
            <select className={inputCls} value={form.active ? "yes" : "no"} onChange={(e) => setForm({ ...form, active: e.target.value === "yes" })}>
              <option value="yes">Активен</option>
              <option value="no">Заблокирован</option>
            </select>
          </Field>
          <Primary onClick={() => void save()}>Сохранить</Primary>
        </Modal>
      )}
    </div>
  );
}
