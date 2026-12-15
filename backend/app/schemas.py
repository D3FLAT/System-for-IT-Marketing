from pydantic import BaseModel, ConfigDict, Field


class StrategyCreate(BaseModel):
    name: str = Field(min_length=1, max_length=200)
    description: str = ""


class StrategyOut(StrategyCreate):
    model_config = ConfigDict(from_attributes=True)
    id: int


class ProjectCreate(BaseModel):
    name: str = Field(min_length=1, max_length=200)
    ap: float = Field(ge=0, le=1, allow_inf_nan=False)
    money: float = Field(0, ge=0, allow_inf_nan=False)
    people: float = Field(0, ge=0, allow_inf_nan=False)
    duration: float = Field(0, ge=0, allow_inf_nan=False)
    goal_ids: list[int] = []


class ProjectOut(ProjectCreate):
    model_config = ConfigDict(from_attributes=True)
    id: int
    strategy_id: int


class EvaluateRequest(BaseModel):
    threshold: float = Field(allow_inf_nan=False)


class EvaluateResponse(BaseModel):
    strategy_id: int
    threshold: float
    accepted: list[ProjectOut]
    rejected: list[ProjectOut]


class ImportSummary(BaseModel):
    kpis_created: int
    measurements_created: int
    measurements_updated: int


class PeriodOut(BaseModel):
    period: str
    plan: float
    fact: float | None
    deviation: float | None
    completion_pct: float | None
    status: str


class KpiTracking(BaseModel):
    kpi_id: int
    name: str
    unit: str
    higher_is_better: bool
    status: str
    periods: list[PeriodOut]


class TrackingResponse(BaseModel):
    strategy_id: int
    ok_threshold: float
    risk_threshold: float
    kpis: list[KpiTracking]


class GoalIn(BaseModel):
    id: int | None = None
    name: str = Field(default="", max_length=200)
    target: str = Field(default="", max_length=200)
    deadline: str = Field(default="", max_length=50)


class GoalOut(BaseModel):
    id: int
    name: str
    target: str
    deadline: str


class PlanIn(BaseModel):
    strengths: list[str] = []
    weaknesses: list[str] = []
    opportunities: list[str] = []
    threats: list[str] = []
    goals: list[GoalIn] = []


class PlanOut(BaseModel):
    strengths: list[str]
    weaknesses: list[str]
    opportunities: list[str]
    threats: list[str]
    goals: list[GoalOut]
    money_limit: float
    people_limit: float
    time_limit: float


class LimitsIn(BaseModel):
    money_limit: float = Field(ge=0, allow_inf_nan=False)
    people_limit: float = Field(ge=0, allow_inf_nan=False)
    time_limit: float = Field(ge=0, allow_inf_nan=False)


class PortfolioProjectOut(BaseModel):
    id: int
    strategy_id: int
    name: str
    ap: float
    money: float
    people: float
    duration: float
    goal_ids: list[int]
    decision: str
    band: str
    priority: str


class BudgetRow(BaseModel):
    name: str
    money: float
    people: float
    duration: float


class BudgetOut(LimitsIn):
    money_used: float
    people_used: float
    time_used: float
    rows: list[BudgetRow]


class ForecastIn(BaseModel):
    budget: float = Field(ge=0, allow_inf_nan=False)
    pool: str = "screened"
    runs: int = Field(200, ge=1, le=5000)


class VariantOut(BaseModel):
    code: str
    title: str
    note: str
    expected: float
    risk: float
    level: str
    project_names: list[str]


class ForecastOut(BaseModel):
    runs: int
    budget: float
    variants: list[VariantOut]


class ReportKpi(BaseModel):
    name: str
    status: str
    plan: float | None
    fact: float | None
    completion_pct: float | None


class ReportOut(BaseModel):
    strategy_name: str
    period: str
    on_track: int
    at_risk: int
    off_track: int
    conclusion: str
    projects: list[PortfolioProjectOut]
    budget: BudgetOut
    forecast: ForecastOut
    kpis: list[ReportKpi]


class UserIn(BaseModel):
    email: str = Field(min_length=3, max_length=200)
    role: str = "manager"
    active: bool = True


class UserPatch(BaseModel):
    email: str | None = Field(default=None, min_length=3, max_length=200)
    role: str | None = None
    active: bool | None = None


class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    email: str
    role: str
    active: bool
