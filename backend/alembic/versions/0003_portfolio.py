"""portfolio: swot, goals, resources, users

Revision ID: 0003
Revises: 0002
"""

import sqlalchemy as sa
from alembic import op

revision = "0003"
down_revision = "0002"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column("strategies", sa.Column("money_limit", sa.Float(), nullable=False, server_default="0"))
    op.add_column("strategies", sa.Column("people_limit", sa.Float(), nullable=False, server_default="0"))
    op.add_column("strategies", sa.Column("time_limit", sa.Float(), nullable=False, server_default="0"))
    op.add_column("projects", sa.Column("money", sa.Float(), nullable=False, server_default="0"))
    op.add_column("projects", sa.Column("people", sa.Float(), nullable=False, server_default="0"))
    op.add_column("projects", sa.Column("duration", sa.Float(), nullable=False, server_default="0"))
    op.add_column(
        "projects",
        sa.Column("decision", sa.String(length=20), nullable=False, server_default="pending"),
    )
    op.create_table(
        "swot_items",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("strategy_id", sa.Integer(), nullable=False),
        sa.Column("kind", sa.String(length=20), nullable=False),
        sa.Column("text", sa.Text(), nullable=False),
        sa.Column("position", sa.Integer(), nullable=False),
        sa.ForeignKeyConstraint(["strategy_id"], ["strategies.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_table(
        "goals",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("strategy_id", sa.Integer(), nullable=False),
        sa.Column("name", sa.String(length=200), nullable=False),
        sa.Column("target", sa.String(length=200), nullable=False),
        sa.Column("deadline", sa.String(length=50), nullable=False),
        sa.ForeignKeyConstraint(["strategy_id"], ["strategies.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_table(
        "project_goals",
        sa.Column("project_id", sa.Integer(), nullable=False),
        sa.Column("goal_id", sa.Integer(), nullable=False),
        sa.ForeignKeyConstraint(["goal_id"], ["goals.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["project_id"], ["projects.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("project_id", "goal_id"),
    )
    op.create_table(
        "app_users",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("email", sa.String(length=200), nullable=False),
        sa.Column("role", sa.String(length=20), nullable=False),
        sa.Column("active", sa.Boolean(), nullable=False),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("email"),
    )


def downgrade() -> None:
    op.drop_table("app_users")
    op.drop_table("project_goals")
    op.drop_table("goals")
    op.drop_table("swot_items")
    op.drop_column("projects", "decision")
    op.drop_column("projects", "duration")
    op.drop_column("projects", "people")
    op.drop_column("projects", "money")
    op.drop_column("strategies", "time_limit")
    op.drop_column("strategies", "people_limit")
    op.drop_column("strategies", "money_limit")
