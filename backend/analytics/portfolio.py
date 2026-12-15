"""Портфель проектов: отсев по AP, ранжирование по синергии, лимиты и прогноз.

Опирается на модель из пояснительной записки:
отсев неэффективных проектов, синергия Kc от общих стратегических целей (2.13)–(2.15),
ограничения денег, людей и времени (2.7)–(2.9), риск как неуспех хотя бы одного проекта (1.2), (2.12).
"""

from __future__ import annotations

import math
import random
from dataclasses import dataclass, field


SCREEN_THRESHOLD = 0.4
HIGH_AP = 0.7
# Границы лингвистической оценки риска: приемлемый / пограничный / неприемлемый.
RISK_MIN = 0.55
RISK_MAX = 0.85


@dataclass(frozen=True)
class Candidate:
    id: int
    name: str
    ap: float
    money: float = 0.0
    people: float = 0.0
    duration: float = 0.0
    goal_ids: tuple[int, ...] = ()


@dataclass(frozen=True)
class Limits:
    """math.inf в поле означает, что лимит не задан и по нему не отсекаем."""

    money: float
    people: float
    duration: float


@dataclass
class ConfigResult:
    accepted: list[Candidate] = field(default_factory=list)
    deferred: list[Candidate] = field(default_factory=list)
    rejected: list[Candidate] = field(default_factory=list)


def efficiency_band(ap: float) -> str:
    if ap >= HIGH_AP:
        return "high"
    if ap >= SCREEN_THRESHOLD:
        return "medium"
    return "low"


def priority_label(ap: float, decision: str) -> str:
    if decision in ("rejected", "pending"):
        return "none"
    if ap >= HIGH_AP:
        return "high"
    return "normal"


def synergy_count(projects: list[Candidate]) -> dict[int, int]:
    """Число других проектов с общей целью: положительная синергия принадлежности целям."""
    goals = {p.id: set(p.goal_ids) for p in projects}
    return {
        p.id: sum(1 for other in projects if other.id != p.id and goals[p.id] & goals[other.id])
        for p in projects
    }


def rank_projects(projects: list[Candidate]) -> list[Candidate]:
    bonus = synergy_count(projects)
    return sorted(projects, key=lambda p: (bonus[p.id], p.ap, -p.id), reverse=True)


def _fits(used: tuple[float, float, float], item: Candidate, limits: Limits) -> bool:
    pairs = (
        (limits.money, used[0], item.money),
        (limits.people, used[1], item.people),
        (limits.duration, used[2], item.duration),
    )
    for limit, current, need in pairs:
        if math.isinf(limit):
            continue
        if current + need > limit + 1e-9:
            return False
    return True


def configure(
    projects: list[Candidate], limits: Limits, threshold: float = SCREEN_THRESHOLD
) -> ConfigResult:
    """Сначала отсев по AP, затем жадная укладка в лимиты в порядке синергии."""
    if not math.isfinite(threshold):
        raise ValueError("threshold должен быть конечным числом")
    rejected = [p for p in projects if p.ap < threshold]
    pool = rank_projects([p for p in projects if p.ap >= threshold])
    accepted: list[Candidate] = []
    deferred: list[Candidate] = []
    used = (0.0, 0.0, 0.0)
    for item in pool:
        if _fits(used, item, limits):
            accepted.append(item)
            used = (used[0] + item.money, used[1] + item.people, used[2] + item.duration)
        else:
            deferred.append(item)
    return ConfigResult(accepted=accepted, deferred=deferred, rejected=rejected)


def failure_risk(projects: list[Candidate]) -> float:
    """Вероятность неуспеха хотя бы одного проекта: 1 − ∏ AP, AP ограничен отрезком [0, 1]."""
    if not projects:
        return 0.0
    survival = 1.0
    for item in projects:
        survival *= min(1.0, max(0.0, item.ap))
    return 1.0 - survival


def risk_level(risk: float) -> str:
    if risk <= RISK_MIN:
        return "low"
    if risk < RISK_MAX:
        return "medium"
    return "high"


def expected_return(projects: list[Candidate], runs: int, seed: int = 1) -> float:
    """Средний результат прогонов: проект приносит свой бюджет с вероятностью AP."""
    if not projects or runs <= 0:
        return 0.0
    rng = random.Random(seed)
    total = 0.0
    for _ in range(runs):
        run_sum = 0.0
        for item in projects:
            effect = item.money if item.money else item.ap
            if rng.random() <= min(1.0, max(0.0, item.ap)):
                run_sum += effect
        total += run_sum
    return total / runs


@dataclass(frozen=True)
class Variant:
    code: str
    title: str
    note: str
    projects: tuple[Candidate, ...]
    expected: float
    risk: float
    level: str


def _pack(projects: list[Candidate], limits: Limits) -> list[Candidate]:
    return configure(projects, limits, threshold=0).accepted


def build_variants(
    candidates: list[Candidate], limits: Limits, budget: float, runs: int, seed: int = 1
) -> list[Variant]:
    base_limits = Limits(budget, limits.people, limits.duration)
    more = Limits(
        budget * 1.5,
        limits.people * 1.5 if not math.isinf(limits.people) else math.inf,
        limits.duration * 1.5 if not math.isinf(limits.duration) else math.inf,
    )
    high = [item for item in candidates if item.ap >= HIGH_AP]
    other_source = high or list(candidates)
    base = _pack(candidates, base_limits)
    other = _pack(other_source, base_limits)
    if {item.id for item in other} == {item.id for item in base} and len(other_source) > 1:
        best = max(other_source, key=lambda item: (item.ap, -item.id))
        other = _pack([best], base_limits)
    packs = (
        ("base", "Вариант 1", "Базовый", base),
        ("more_budget", "Вариант 2", "Больше бюджет", _pack(candidates, more)),
        ("other_set", "Вариант 3", "Другой набор проектов", other),
    )
    variants: list[Variant] = []
    for code, title, note, chosen in packs:
        risk = failure_risk(chosen)
        variants.append(
            Variant(
                code=code,
                title=title,
                note=note,
                projects=tuple(chosen),
                expected=expected_return(chosen, runs, seed),
                risk=risk,
                level=risk_level(risk),
            )
        )
    return variants
