"""Сводка для экрана отчётов и файл Excel."""

from io import BytesIO

from openpyxl import Workbook

from .. import models, schemas
from .portfolio import budget_out, forecast, project_out
from .tracking import track_strategy


def _last_period(kpi):
    if not kpi.periods:
        return None
    with_fact = [period for period in kpi.periods if period.fact is not None]
    return with_fact[-1] if with_fact else kpi.periods[-1]


def build_report(strategy: models.Strategy) -> schemas.ReportOut:
    tracking = track_strategy(strategy, 95.0, 80.0)
    counts = {"on_track": 0, "at_risk": 0, "off_track": 0}
    kpis: list[schemas.ReportKpi] = []
    periods: list[str] = []
    for kpi in tracking.kpis:
        if kpi.status in counts:
            counts[kpi.status] += 1
        last = _last_period(kpi)
        if last is not None:
            periods.append(last.period)
        kpis.append(
            schemas.ReportKpi(
                name=kpi.name,
                status=kpi.status,
                plan=None if last is None else last.plan,
                fact=None if last is None else last.fact,
                completion_pct=None if last is None else last.completion_pct,
            )
        )
    if not tracking.kpis:
        conclusion = "План и факт ещё не загружены. Ниже — проекты, бюджет и сравнение вариантов."
    elif counts["off_track"]:
        conclusion = "Есть показатели с отставанием. Имеет смысл пересмотреть отложенные проекты и лимиты."
    elif counts["at_risk"]:
        conclusion = "Часть показателей в зоне риска. Контролируйте факт на следующем периоде."
    else:
        conclusion = "Показатели с фактом в целом держатся в норме."

    budget = strategy.money_limit if strategy.money_limit > 0 else sum(project.money for project in strategy.projects)
    return schemas.ReportOut(
        strategy_name=strategy.name,
        period=max(periods) if periods else "—",
        on_track=counts["on_track"],
        at_risk=counts["at_risk"],
        off_track=counts["off_track"],
        conclusion=conclusion,
        projects=[project_out(project) for project in strategy.projects],
        budget=budget_out(strategy),
        forecast=forecast(strategy, schemas.ForecastIn(budget=budget, pool="screened", runs=200)),
        kpis=kpis,
    )


def report_xlsx(report: schemas.ReportOut) -> bytes:
    book = Workbook()
    summary = book.active
    summary.title = "Итоги"
    summary.append(["Стратегия", report.strategy_name])
    summary.append(["Период", report.period])
    summary.append(["В норме", report.on_track])
    summary.append(["Риск", report.at_risk])
    summary.append(["Отставание", report.off_track])
    summary.append(["Выводы", report.conclusion])

    projects = book.create_sheet("Проекты")
    projects.append(["Проект", "AP", "Оценка", "Решение", "Деньги", "Люди", "Срок"])
    for project in report.projects:
        projects.append(
            [project.name, project.ap, project.band, project.decision, project.money, project.people, project.duration]
        )

    budget = book.create_sheet("Бюджет")
    budget.append(["Лимит денег", report.budget.money_limit, "Использовано", report.budget.money_used])
    budget.append(["Лимит людей", report.budget.people_limit, "Использовано", report.budget.people_used])
    budget.append(["Лимит времени", report.budget.time_limit, "Использовано", report.budget.time_used])
    budget.append([])
    budget.append(["Проект", "Деньги", "Люди", "Срок"])
    for row in report.budget.rows:
        budget.append([row.name, row.money, row.people, row.duration])

    kpis = book.create_sheet("Показатели")
    kpis.append(["Показатель", "Статус", "План", "Факт", "Выполнение"])
    for kpi in report.kpis:
        kpis.append([kpi.name, kpi.status, kpi.plan, kpi.fact, kpi.completion_pct])

    variants = book.create_sheet("Варианты")
    variants.append(["Вариант", "Условие", "Ожидаемый результат", "Риск", "Уровень", "Проекты"])
    for variant in report.forecast.variants:
        variants.append(
            [
                variant.title,
                variant.note,
                variant.expected,
                variant.risk,
                variant.level,
                ", ".join(variant.project_names),
            ]
        )

    buffer = BytesIO()
    book.save(buffer)
    return buffer.getvalue()
