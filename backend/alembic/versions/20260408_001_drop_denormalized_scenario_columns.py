"""Remove denormalized scenario_title and scenario_mode from user_submissions

These columns were redundantly stored with every submission.
After this migration, scenario details are fetched on-demand from the scenarios table.

Revision ID: 20260408_001
Revises: 20260407_001
Create Date: 2026-04-08 00:00:00.000000

"""
from alembic import op
import sqlalchemy as sa
import logging

# revision identifiers, used by Alembic
revision = '20260408_001'
down_revision = '20260407_001'
branch_labels = None
depends_on = None

logger = logging.getLogger('alembic.env')


def upgrade() -> None:
    """
    Drop denormalized columns from user_submissions.
    
    These columns were created to avoid extra DB queries, but they become
    stale when scenarios are updated. We'll fetch scenario details on-demand
    from the scenarios table instead.
    
    ⚠️ This drops columns, but data can be reconstructed from scenario_id FK.
    """
    
    logger.info("Removing denormalized columns from user_submissions table...")
    
    # Check if columns exist before dropping (safety)
    cols_to_drop = [
        ('user_submissions', 'scenario_title'),
        ('user_submissions', 'scenario_mode'),
    ]
    
    for table, column in cols_to_drop:
        try:
            # Attempt to drop the column
            op.drop_column(table, column)
            logger.info(f"✓ Dropped: {table}.{column}")
        except sa.exc.OperationalError as e:
            error_msg = str(e).lower()
            if 'column' in error_msg and ('does not exist' in error_msg or 'unknown' in error_msg):
                logger.info(f"⊗ Column already absent: {table}.{column}")
            else:
                logger.error(f"✗ Unexpected error dropping {table}.{column}: {e}")
                raise
        except Exception as e:
            logger.error(f"✗ Failed to drop {table}.{column}: {type(e).__name__}: {e}")
            raise
    
    logger.info("✓ Denormalized columns removed. Scenario data now fetched on-demand from scenarios table.")


def downgrade() -> None:
    """
    Restore denormalized columns (in case of rollback).
    
    WARNING: Historical data will NOT be restored. This only recreates
    the column structure. You would need to backfill from submissions
    that occurred after deletion, or from a backup.
    """
    
    logger.warning("⚠ REVERTING: Adding back denormalized scenario columns...")
    logger.warning("⚠ Historical scenario titles/modes will NOT be restored!")
    
    try:
        op.add_column('user_submissions',
                     sa.Column('scenario_title', sa.String(200), nullable=True))
        logger.info("✓ Restored: user_submissions.scenario_title")
    except Exception as e:
        logger.warning(f"⚠ Column scenario_title may already exist: {e}")
    
    try:
        op.add_column('user_submissions',
                     sa.Column('scenario_mode', sa.String(20), nullable=True))
        logger.info("✓ Restored: user_submissions.scenario_mode")
    except Exception as e:
        logger.warning(f"⚠ Column scenario_mode may already exist: {e}")
