export type Status = "on_track" | "at_risk" | "off_track" | "no_data";

export interface Period {
  period: string;
  plan: number;
  fact: number | null;
  deviation: number | null;
  completion_pct: number | null;
  status: Status;
}
export interface KpiTracking {
  kpi_id: number;
  name: string;
  unit: string;
  higher_is_better: boolean;
  status: Status;
  periods: Period[];
}
export interface Tracking {
  strategy_id: number;
  ok_threshold: number;
  risk_threshold: number;
  kpis: KpiTracking[];
}
export interface Strategy {
  id: number;
  name: string;
  description: string;
}
export interface ImportSummary {
  kpis_created: number;
  measurements_created: number;
  measurements_updated: number;
}

// В dev Vite проксирует /api на backend. В собранном приложении интерфейс и API на одном порту.
const prefix = import.meta.env.DEV ? "/api" : "";

async function req<T>(path: string, init?: RequestInit): Promise<T> {
  const r = await fetch(`${prefix}${path}`, init);
  if (!r.ok) {
    let msg = `Ошибка ${r.status}`;
    try {
      const detail = (await r.json()).detail;
      msg = Array.isArray(detail)
        ? detail.map((e: unknown) => (typeof e === "string" ? e : (e as { msg: string }).msg)).join("\n")
        : String(detail ?? msg);
    } catch {
      /* тело ответа не JSON */
    }
    throw new Error(msg);
  }
  return r.json() as Promise<T>;
}

export const listStrategies = () => req<Strategy[]>("/strategies");

export const createStrategy = (name: string) =>
  req<Strategy>("/strategies", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name }),
  });

export const getTracking = (id: number) => req<Tracking>(`/strategies/${id}/tracking`);

export const uploadFile = (id: number, file: File) => {
  const body = new FormData();
  body.append("file", file);
  return req<ImportSummary>(`/strategies/${id}/import`, { method: "POST", body });
};

export interface Goal {
  id: number;
  name: string;
  target: string;
  deadline: string;
}
export interface Plan {
  strengths: string[];
  weaknesses: string[];
  opportunities: string[];
  threats: string[];
  goals: Goal[];
  money_limit: number;
  people_limit: number;
  time_limit: number;
}
export interface GoalDraft {
  id?: number;
  name: string;
  target: string;
  deadline: string;
}
export interface PortfolioProject {
  id: number;
  name: string;
  ap: number;
  money: number;
  people: number;
  duration: number;
  goal_ids: number[];
  decision: "pending" | "accepted" | "deferred" | "rejected";
  band: "high" | "medium" | "low";
  priority: "high" | "normal" | "none";
}
export interface Budget {
  money_limit: number;
  people_limit: number;
  time_limit: number;
  money_used: number;
  people_used: number;
  time_used: number;
  rows: { name: string; money: number; people: number; duration: number }[];
}
export interface Variant {
  code: string;
  title: string;
  note: string;
  expected: number;
  risk: number;
  level: "low" | "medium" | "high";
  project_names: string[];
}
export interface Forecast {
  runs: number;
  budget: number;
  variants: Variant[];
}
export interface ReportKpi {
  name: string;
  status: Status;
  plan: number | null;
  fact: number | null;
  completion_pct: number | null;
}
export interface Report {
  strategy_name: string;
  period: string;
  on_track: number;
  at_risk: number;
  off_track: number;
  conclusion: string;
  projects: PortfolioProject[];
  budget: Budget;
  forecast: Forecast;
  kpis: ReportKpi[];
}
export interface AppUser {
  id: number;
  email: string;
  role: "manager" | "admin";
  active: boolean;
}

const json = (body: unknown): RequestInit => ({
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(body),
});

export const getPlan = (id: number) => req<Plan>(`/strategies/${id}/plan`);
export const savePlan = (
  id: number,
  plan: { strengths: string[]; weaknesses: string[]; opportunities: string[]; threats: string[]; goals: GoalDraft[] },
) => req<Plan>(`/strategies/${id}/plan`, { method: "PUT", ...json(plan) });
export const listPortfolio = (id: number) => req<PortfolioProject[]>(`/strategies/${id}/portfolio`);
export const addProject = (
  id: number,
  project: { name: string; ap: number; money: number; people: number; duration: number; goal_ids: number[] },
) => req(`/strategies/${id}/projects`, { method: "POST", ...json(project) });
export const selectProjects = (id: number) => req<PortfolioProject[]>(`/strategies/${id}/select`, { method: "POST" });
export const getBudget = (id: number) => req<Budget>(`/strategies/${id}/budget`);
export const saveLimits = (id: number, limits: { money_limit: number; people_limit: number; time_limit: number }) =>
  req<Budget>(`/strategies/${id}/limits`, { method: "PUT", ...json(limits) });
export const runForecast = (id: number, body: { budget: number; pool: string; runs: number }) =>
  req<Forecast>(`/strategies/${id}/forecast`, { method: "POST", ...json(body) });
export const getReport = (id: number) => req<Report>(`/strategies/${id}/report`);
export const listUsers = () => req<AppUser[]>("/users");
export const createUser = (body: { email: string; role: string; active: boolean }) =>
  req<AppUser>("/users", { method: "POST", ...json(body) });
export const updateUser = (id: number, body: { email?: string; role?: string; active?: boolean }) =>
  req<AppUser>(`/users/${id}`, { method: "PATCH", ...json(body) });

export async function downloadReport(id: number): Promise<void> {
  const response = await fetch(`${prefix}/strategies/${id}/report.xlsx`);
  if (!response.ok) throw new Error(`Ошибка ${response.status}`);
  const blob = await response.blob();
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = "report.xlsx";
  link.click();
  URL.revokeObjectURL(link.href);
}
