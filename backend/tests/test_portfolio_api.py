def _plan(client, sid):
    response = client.put(
        f"/strategies/{sid}/plan",
        json={
            "strengths": ["Сильная команда разработки"],
            "weaknesses": ["Нет отдела маркетинга"],
            "opportunities": ["Рост спроса на отечественное ПО"],
            "threats": ["Усиление конкурентов"],
            "goals": [
                {"name": "Клиенты", "target": "100 новых клиентов", "deadline": "2026-Q4"},
                {"name": "Стоимость", "target": "не выше 5 000 ₽", "deadline": "2026-Q3"},
                {"name": "Узнаваемость", "target": "охват 50 000", "deadline": "2026-Q4"},
            ],
        },
    )
    assert response.status_code == 200
    return response.json()["goals"]


def test_selection_budget_and_forecast(client):
    sid = client.post("/strategies", json={"name": "Стратегия"}).json()["id"]
    goals = _plan(client, sid)
    goal_ids = [goal["id"] for goal in goals]
    specs = [
        ("Контекстная реклама", 0.85, 400000, 2, 90, [goal_ids[0], goal_ids[2]]),
        ("Вебинары для клиентов", 0.55, 120000, 3, 60, [goal_ids[0]]),
        ("Обновление сайта", 0.8, 350000, 4, 120, [goal_ids[2]]),
        ("Email-рассылки", 0.5, 40000, 1, 30, [goal_ids[0]]),
        ("Участие в выставках", 0.25, 500000, 2, 14, [goal_ids[2]]),
    ]
    for name, ap, money, people, duration, linked in specs:
        response = client.post(
            f"/strategies/{sid}/projects",
            json={"name": name, "ap": ap, "money": money, "people": people, "duration": duration, "goal_ids": linked},
        )
        assert response.status_code == 201

    limits = client.put(
        f"/strategies/{sid}/limits",
        json={"money_limit": 700000, "people_limit": 8, "time_limit": 300},
    )
    assert limits.status_code == 200
    body = limits.json()
    assert body["money_used"] == 560000
    assert body["people_used"] == 6
    assert [row["name"] for row in body["rows"]] == [
        "Контекстная реклама",
        "Вебинары для клиентов",
        "Email-рассылки",
    ]

    forecast = client.post(
        f"/strategies/{sid}/forecast",
        json={"budget": 700000, "pool": "screened", "runs": 30},
    )
    assert forecast.status_code == 200
    variants = {item["code"]: item for item in forecast.json()["variants"]}
    assert "Обновление сайта" in variants["more_budget"]["project_names"]
    assert variants["other_set"]["project_names"] == ["Контекстная реклама"]
    assert variants["other_set"]["level"] == "low"

    report = client.get(f"/strategies/{sid}/report")
    assert report.status_code == 200
    assert report.json()["conclusion"]
    excel = client.get(f"/strategies/{sid}/report.xlsx")
    assert excel.status_code == 200
    assert excel.content[:2] == b"PK"


def test_users_roundtrip(client):
    created = client.post("/users", json={"email": "lead@example.com", "role": "admin", "active": True})
    assert created.status_code == 201
    user_id = created.json()["id"]
    updated = client.patch(f"/users/{user_id}", json={"active": False, "role": "manager"})
    assert updated.status_code == 200
    assert updated.json()["active"] is False
    assert client.post("/users", json={"email": "lead@example.com", "role": "manager"}).status_code == 409
