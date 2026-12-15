from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import Response
from sqlalchemy.orm import Session

from .. import schemas
from ..db import get_db
from ..services.portfolio import budget_out, forecast, plan_out, project_out, run_selection, save_limits, save_plan
from ..services.reports import build_report, report_xlsx
from .strategies import _get_strategy

router = APIRouter(prefix="/strategies", tags=["portfolio"])


@router.get("/{strategy_id}/plan", response_model=schemas.PlanOut)
def get_plan(strategy_id: int, db: Session = Depends(get_db)):
    return plan_out(_get_strategy(db, strategy_id))


@router.put("/{strategy_id}/plan", response_model=schemas.PlanOut)
def put_plan(strategy_id: int, data: schemas.PlanIn, db: Session = Depends(get_db)):
    return save_plan(db, _get_strategy(db, strategy_id), data)


@router.get("/{strategy_id}/portfolio", response_model=list[schemas.PortfolioProjectOut])
def portfolio(strategy_id: int, db: Session = Depends(get_db)):
    return [project_out(project) for project in _get_strategy(db, strategy_id).projects]


@router.post("/{strategy_id}/select", response_model=list[schemas.PortfolioProjectOut])
def select_projects(strategy_id: int, db: Session = Depends(get_db)):
    return run_selection(db, _get_strategy(db, strategy_id))


@router.get("/{strategy_id}/budget", response_model=schemas.BudgetOut)
def budget(strategy_id: int, db: Session = Depends(get_db)):
    return budget_out(_get_strategy(db, strategy_id))


@router.put("/{strategy_id}/limits", response_model=schemas.BudgetOut)
def limits(strategy_id: int, data: schemas.LimitsIn, db: Session = Depends(get_db)):
    return save_limits(db, _get_strategy(db, strategy_id), data)


@router.post("/{strategy_id}/forecast", response_model=schemas.ForecastOut)
def forecast_variants(strategy_id: int, data: schemas.ForecastIn, db: Session = Depends(get_db)):
    if data.pool not in {"screened", "accepted", "high"}:
        raise HTTPException(status_code=422, detail="Набор проектов: screened, accepted или high")
    return forecast(_get_strategy(db, strategy_id), data)


@router.get("/{strategy_id}/report", response_model=schemas.ReportOut)
def report(strategy_id: int, db: Session = Depends(get_db)):
    return build_report(_get_strategy(db, strategy_id))


@router.get("/{strategy_id}/report.xlsx")
def report_excel(strategy_id: int, db: Session = Depends(get_db)):
    payload = report_xlsx(build_report(_get_strategy(db, strategy_id)))
    return Response(
        content=payload,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": "attachment; filename=report.xlsx"},
    )
