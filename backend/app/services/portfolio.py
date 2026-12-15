"""Связка портфеля проектов с базой: план, отбор, бюджет и прогноз."""

from __future__ import annotations

import math

from analytics.portfolio import (
    SCREEN_THRESHOLD,
    Candidate,
    Limits,
    build_variants,
    configure,
    efficiency_band,
    priority_label,
)

from .. import models, schemas


def _lines(strategy: models.Strategy, kind: str) -> list[str]:
    return [item.text for item in strategy.swot_items if item.kind == kind]


def plan_out(strategy: models.Strategy) -> schemas.PlanOut:
    return schemas.PlanOut(
        strengths=_lines(strategy, "strength"),
        weaknesses=_lines(strategy, "weakness"),
        opportunities=_lines(strategy, "opportunity"),
        threats=_lines(strategy, "threat"),
        goals=[
            schemas.GoalOut(id=goal.id, name=goal.name, target=goal.target, deadline=goal.deadline)
            for goal in strategy.goals
        ],
        money_limit=strategy.money_limit,
        people_limit=strategy.people_limit,
        time_limit=strategy.time_limit,
    )


def save_plan(db, strategy: models.Strategy, data: schemas.PlanIn) -> schemas.PlanOut:
    strategy.swot_items.clear()
    groups = (
        ("strength", data.strengths),
        ("weakness", data.weaknesses),
        ("opportunity", data.opportunities),
        ("threat", data.threats),
    )
    for kind, lines in groups:
        position = 0
        for line in lines:
            text = line.strip()
            if not text:
                continue
            strategy.swot_items.append(models.SwotItem(kind=kind, text=text, position=position))
            position += 1

    existing = {goal.id: goal for goal in strategy.goals}
    keep: set[int] = set()
    for incoming in data.goals:
        name = incoming.name.strip()
        if not name:
            continue
        if incoming.id and incoming.id in existing:
            row = existing[incoming.id]
            row.name = name
            row.target = incoming.target.strip()
            row.deadline = incoming.deadline.strip()
            keep.add(row.id)
        else:
            strategy.goals.append(
                models.Goal(name=name, target=incoming.target.strip(), deadline=incoming.deadline.strip())
            )
    for goal_id, row in existing.items():
        if goal_id not in keep:
            row.projects.clear()
            strategy.goals.remove(row)
    db.commit()
    db.refresh(strategy)
    return plan_out(strategy)


def project_out(project: models.Project) -> schemas.PortfolioProjectOut:
    decision = project.decision or "pending"
    return schemas.PortfolioProjectOut(
        id=project.id,
        strategy_id=project.strategy_id,
        name=project.name,
        ap=project.ap,
        money=project.money,
        people=project.people,
        duration=project.duration,
        goal_ids=sorted(goal.id for goal in project.goals),
        decision=decision,
        band=efficiency_band(project.ap),
        priority=priority_label(project.ap, decision),
    )


def _candidate(project: models.Project) -> Candidate:
    return Candidate(
        id=project.id,
        name=project.name,
        ap=project.ap,
        money=project.money or 0.0,
        people=project.people or 0.0,
        duration=project.duration or 0.0,
        goal_ids=tuple(sorted(goal.id for goal in project.goals)),
    )


def stored_limits(strategy: models.Strategy) -> Limits:
    def cap(value: float) -> float:
        return math.inf if value is None or value <= 0 else float(value)

    return Limits(cap(strategy.money_limit), cap(strategy.people_limit), cap(strategy.time_limit))


def run_selection(db, strategy: models.Strategy) -> list[schemas.PortfolioProjectOut]:
    projects = list(strategy.projects)
    result = configure([_candidate(project) for project in projects], stored_limits(strategy), SCREEN_THRESHOLD)
    decisions = {item.id: "accepted" for item in result.accepted}
    decisions.update({item.id: "deferred" for item in result.deferred})
    decisions.update({item.id: "rejected" for item in result.rejected})
    for project in projects:
        project.decision = decisions.get(project.id, "rejected")
    db.commit()
    for project in projects:
        db.refresh(project)
    return [project_out(project) for project in projects]


def budget_out(strategy: models.Strategy) -> schemas.BudgetOut:
    accepted = [project for project in strategy.projects if project.decision == "accepted"]
    return schemas.BudgetOut(
        money_limit=strategy.money_limit,
        people_limit=strategy.people_limit,
        time_limit=strategy.time_limit,
        money_used=sum(project.money for project in accepted),
        people_used=sum(project.people for project in accepted),
        time_used=sum(project.duration for project in accepted),
        rows=[
            schemas.BudgetRow(
                name=project.name, money=project.money, people=project.people, duration=project.duration
            )
            for project in accepted
        ],
    )


def save_limits(db, strategy: models.Strategy, data: schemas.LimitsIn) -> schemas.BudgetOut:
    strategy.money_limit = data.money_limit
    strategy.people_limit = data.people_limit
    strategy.time_limit = data.time_limit
    db.commit()
    db.refresh(strategy)
    run_selection(db, strategy)
    return budget_out(strategy)


def _pool(strategy: models.Strategy, pool: str) -> list[Candidate]:
    chosen: list[Candidate] = []
    for project in strategy.projects:
        item = _candidate(project)
        if pool == "high" and item.ap >= 0.7:
            chosen.append(item)
        elif pool == "accepted" and project.decision == "accepted":
            chosen.append(item)
        elif pool == "screened" and item.ap >= SCREEN_THRESHOLD:
            chosen.append(item)
    return chosen


def forecast(strategy: models.Strategy, data: schemas.ForecastIn) -> schemas.ForecastOut:
    if data.pool not in {"screened", "accepted", "high"}:
        data.pool = "screened"
    limits = stored_limits(strategy)
    variants = build_variants(_pool(strategy, data.pool), limits, data.budget, data.runs)
    return schemas.ForecastOut(
        runs=data.runs,
        budget=data.budget,
        variants=[
            schemas.VariantOut(
                code=variant.code,
                title=variant.title,
                note=variant.note,
                expected=variant.expected,
                risk=variant.risk,
                level=variant.level,
                project_names=[item.name for item in variant.projects],
            )
            for variant in variants
        ],
    )
