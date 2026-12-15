import math

from analytics.portfolio import (
    HIGH_AP,
    Candidate,
    Limits,
    build_variants,
    configure,
    failure_risk,
    rank_projects,
    risk_level,
)


def _demo() -> list[Candidate]:
    return [
        Candidate(1, "Контекстная реклама", 0.85, 400_000, 2, 90, (1, 3)),
        Candidate(2, "Вебинары для клиентов", 0.55, 120_000, 3, 60, (1,)),
        Candidate(3, "Обновление сайта", 0.8, 350_000, 4, 120, (3,)),
        Candidate(4, "Email-рассылки", 0.5, 40_000, 1, 30, (1,)),
        Candidate(5, "Участие в выставках", 0.25, 500_000, 2, 14, (3,)),
    ]


def test_rank_puts_shared_goals_first():
    screened = [item for item in _demo() if item.ap >= 0.4]
    assert [item.name for item in rank_projects(screened)] == [
        "Контекстная реклама",
        "Вебинары для клиентов",
        "Email-рассылки",
        "Обновление сайта",
    ]


def test_configure_matches_resource_story():
    result = configure(_demo(), Limits(700_000, 8, 300))
    assert [item.name for item in result.accepted] == [
        "Контекстная реклама",
        "Вебинары для клиентов",
        "Email-рассылки",
    ]
    assert [item.name for item in result.deferred] == ["Обновление сайта"]
    assert [item.name for item in result.rejected] == ["Участие в выставках"]


def test_risk_levels_follow_union_of_failures():
    accepted = configure(_demo(), Limits(700_000, 8, 300)).accepted
    assert risk_level(failure_risk(accepted)) == "medium"
    high = [item for item in _demo() if item.ap >= HIGH_AP]
    packed = configure(high, Limits(700_000, 8, 300), threshold=0).accepted
    assert [item.name for item in packed] == ["Контекстная реклама"]
    assert risk_level(failure_risk(packed)) == "low"
    assert math.isclose(failure_risk(packed), 0.15)


def test_more_budget_includes_deferred_project():
    limits = Limits(math.inf, 8, 300)
    screened = [item for item in _demo() if item.ap >= 0.4]
    variants = build_variants(screened, limits, budget=700_000, runs=20)
    by_code = {variant.code: variant for variant in variants}
    assert [item.name for item in by_code["more_budget"].projects] == [
        "Контекстная реклама",
        "Вебинары для клиентов",
        "Email-рассылки",
        "Обновление сайта",
    ]
    assert by_code["more_budget"].level == "medium"
    assert by_code["other_set"].level == "low"
    assert by_code["more_budget"].expected > by_code["base"].expected > by_code["other_set"].expected
