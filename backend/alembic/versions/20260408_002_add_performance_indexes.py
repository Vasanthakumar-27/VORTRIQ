"""Add performance indexes to high-query tables

This migration adds indexes to columns frequently used in WHERE clauses,
JOIN conditions, and ORDER BY statements. These indexes significantly
improve pagination and filtering performance.

Revision ID: 20260408_002
Revises: 20260408_001
Create Date: 2026-04-08 00:01:00.000000

"""
from alembic import op
import sqlalchemy as sa
import logging

# revision identifiers, used by Alembic
revision = '20260408_002'
down_revision = '20260408_001'
branch_labels = None
depends_on = None

logger = logging.getLogger('alembic.env')


def upgrade() -> None:
    """
    Add performance indexes to improve query efficiency.
    
    Indexed columns and their usage:
    - user_submissions(user_id, scenario_id, submitted_at): pagination/filtering
    - achievements(user_id): user-specific achievement queries
    - user_progress(user_id, scenario_id): progress lookup, history queries
    - scenarios(mode, difficulty): scenario listing/filtering
    """
    
    logger.info("Adding performance indexes to improve query efficiency...")
    
    indexes = [
        # Table, columns, index name, description
        ("user_submissions", ["user_id", "submitted_at"], "idx_user_subs_user_submitted", 
         "Optimize: Get user's submissions paginated & sorted"),
        ("user_submissions", ["scenario_id"], "idx_user_subs_scenario",
         "Optimize: Find submissions for specific scenario"),
        # achievements(user_id) is in user_achievements table, not achievements
        ("user_achievements", ["user_id"], "idx_user_achievements_user",
         "Optimize: Get user's achievements list"),
        ("user_progress", ["user_id", "scenario_id"], "idx_progress_user_scenario",
         "Optimize: Check user's progress on scenario"),
        ("user_progress", ["user_id"], "idx_progress_user",
         "Optimize: Get user's progress across all scenarios"),
        ("user_progress", ["scenario_id"], "idx_progress_scenario",
         "Optimize: Find which users attempted scenario"),
        ("scenarios", ["mode", "difficulty"], "idx_scenarios_mode_difficulty",
         "Optimize: Filter scenarios by mode and difficulty"),
        ("scenarios", ["is_active"], "idx_scenarios_active",
         "Optimize: List only active scenarios"),
    ]
    
    created = 0
    skipped = 0
    
    for table, columns, index_name, description in indexes:
        try:
            logger.info(f"Creating index: {index_name} on {table}({', '.join(columns)})")
            logger.info(f"  Purpose: {description}")
            
            # Create the index
            op.create_index(
                index_name,
                table,
                columns,
                if_not_exists=True,  # Skip if already exists
            )
            logger.info(f"  ✓ Index created successfully")
            created += 1
            
        except sa.exc.OperationalError as e:
            error_msg = str(e).lower()
            if 'already exists' in error_msg or 'duplicate' in error_msg:
                logger.info(f"  ⊗ Index already exists, skipping")
                skipped += 1
            else:
                logger.error(f"  ✗ Unexpected error: {e}")
                raise
        except Exception as e:
            logger.error(f"  ✗ Failed to create index {index_name}: {type(e).__name__}: {e}")
            raise
    
    logger.info(f"✓ Performance indexes added: {created} created, {skipped} already existed")
    logger.info("Index Strategy:")
    logger.info("  • Composite indexes (user_id, submitted_at) allow single-field lookups")
    logger.info("  • Single-field indexes on ForeignKeys reduce sequential scan")
    logger.info("  • Indexes on filters (mode, difficulty, is_active) speed listing queries")


def downgrade() -> None:
    """
    Remove performance indexes (not recommended in production).
    
    WARNING: Removing indexes will cause queries to return to sequential scans,
    significantly degrading performance on large tables.
    """
    
    logger.warning("⚠ REVERTING: Removing performance indexes...")
    logger.warning("⚠ WARNING: This will significantly degrade query performance!")
    
    index_names = [
        "idx_user_subs_user_submitted",
        "idx_user_subs_scenario",
        "idx_achievements_user",
        "idx_progress_user_scenario",
        "idx_progress_user",
        "idx_progress_scenario",
        "idx_scenarios_mode_difficulty",
        "idx_scenarios_active",
    ]
    
    for index_name in index_names:
        try:
            op.drop_index(index_name, if_exists=True)
            logger.info(f"✓ Dropped index: {index_name}")
        except Exception as e:
            logger.warning(f"⚠ Failed to drop index {index_name}: {e}")
