"""Пример стратегии, если база ещё пустая: цифры сходятся с экранами макета."""

from sqlalchemy import func, select

from . import models
from .db import SessionLocal
from .services.portfolio import run_selection


def seed_if_empty() -> None:
    db = SessionLocal()
    try:
        if db.scalar(select(func.count()).select_from(models.User)) == 0:
            db.add_all(
                [
                    models.User(email="manager@example.com", role="manager", active=True),
                    models.User(email="admin@example.com", role="admin", active=True),
                    models.User(email="analyst@example.com", role="manager", active=False),
                ]
            )
        created = False
        if db.scalar(select(func.count()).select_from(models.Strategy)) == 0:
            created = True
            strategy = models.Strategy(
                name="Маркетинговая стратегия 2026",
                description="Пример портфеля",
                money_limit=700_000,
                people_limit=8,
                time_limit=300,
            )
            db.add(strategy)
            db.flush()
            swot = {
                "strength": ["Сильная команда разработки", "Опыт работы с корпоративными клиентами"],
                "weakness": ["Нет отдела маркетинга", "Небольшой бюджет на продвижение"],
                "opportunity": ["Рост спроса на отечественное ПО", "Новые каналы онлайн-продвижения"],
                "threat": ["Усиление конкурентов", "Рост стоимости рекламы"],
            }
            for kind, lines in swot.items():
                for position, text in enumerate(lines):
                    db.add(models.SwotItem(strategy_id=strategy.id, kind=kind, text=text, position=position))
            goals = []
            for name, target, deadline in (
                ("Увеличить число клиентов", "100 новых клиентов", "2026-Q4"),
                ("Снизить стоимость привлечения клиента", "не выше 5 000 ₽", "2026-Q3"),
                ("Повысить узнаваемость компании", "охват 50 000", "2026-Q4"),
            ):
                goal = models.Goal(strategy_id=strategy.id, name=name, target=target, deadline=deadline)
                db.add(goal)
                goals.append(goal)
            db.flush()
            specs = (
                ("Контекстная реклама", 0.85, 400_000, 2, 90, (0, 2)),
                ("Вебинары для клиентов", 0.55, 120_000, 3, 60, (0,)),
                ("Обновление сайта", 0.8, 350_000, 4, 120, (2,)),
                ("Email-рассылки", 0.5, 40_000, 1, 30, (0,)),
                ("Участие в выставках", 0.25, 500_000, 2, 14, (2,)),
            )
            for name, ap, money, people, duration, indexes in specs:
                project = models.Project(
                    strategy_id=strategy.id,
                    name=name,
                    ap=ap,
                    money=money,
                    people=people,
                    duration=duration,
                )
                project.goals = [goals[index] for index in indexes]
                db.add(project)
        db.commit()
        if created:
            strategy = db.scalars(select(models.Strategy).order_by(models.Strategy.id)).first()
            run_selection(db, strategy)
    finally:
        db.close()
