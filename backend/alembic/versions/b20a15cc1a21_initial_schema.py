"""initial_schema

Revision ID: b20a15cc1a21
Revises: 
Create Date: 2026-03-12 22:09:40.692004

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'b20a15cc1a21'
down_revision: Union[str, None] = None
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # SQLite doesn't support ALTER COLUMN for NOT NULL constraints
    # Tables are created by ORM at startup, so we skip this migration
    pass


def downgrade() -> None:
    pass
