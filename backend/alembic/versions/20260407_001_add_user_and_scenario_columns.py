"""Add user profile columns, hints tracking, and scenario metadata

Replaces soft migrations that were previously in app/main.py lifespan().
This migration adds all necessary columns with proper error handling and logging.

Revision ID: 20260407_001
Revises: b20a15cc1a21
Create Date: 2026-04-07 00:00:00.000000

"""
from alembic import op
import sqlalchemy as sa
import logging

# revision identifiers, used by Alembic
revision = '20260407_001'
down_revision = 'b20a15cc1a21'
branch_labels = None
depends_on = None

# Set up logging for migration
logger = logging.getLogger('alembic.env')


def upgrade() -> None:
    """
    Apply migrations. Creates columns that were being added via soft migrations.
    Logs each step for debugging and future reference.
    """
    
    # Define all columns to add with their table location
    migrations_to_apply = [
        # User progress: hints tracking
        {
            'table': 'user_progress',
            'column': 'hints_used',
            'stmt': 'ALTER TABLE user_progress ADD COLUMN hints_used INTEGER DEFAULT 0',
            'description': 'Track hints used in scenario attempts',
        },
        # User social/profile fields
        {
            'table': 'users',
            'column': 'github',
            'stmt': 'ALTER TABLE users ADD COLUMN github VARCHAR(100)',
            'description': 'GitHub profile URL',
        },
        {
            'table': 'users',
            'column': 'linkedin',
            'stmt': 'ALTER TABLE users ADD COLUMN linkedin VARCHAR(200)',
            'description': 'LinkedIn profile URL',
        },
        {
            'table': 'users',
            'column': 'full_name',
            'stmt': 'ALTER TABLE users ADD COLUMN full_name VARCHAR(100)',
            'description': 'User full name',
        },
        {
            'table': 'users',
            'column': 'phone',
            'stmt': 'ALTER TABLE users ADD COLUMN phone VARCHAR(20)',
            'description': 'User phone number',
        },
        {
            'table': 'users',
            'column': 'location',
            'stmt': 'ALTER TABLE users ADD COLUMN location VARCHAR(100)',
            'description': 'User location',
        },
        {
            'table': 'users',
            'column': 'occupation',
            'stmt': 'ALTER TABLE users ADD COLUMN occupation VARCHAR(100)',
            'description': 'User occupation/job title',
        },
        {
            'table': 'users',
            'column': 'company',
            'stmt': 'ALTER TABLE users ADD COLUMN company VARCHAR(100)',
            'description': 'User company name',
        },
        {
            'table': 'users',
            'column': 'bio',
            'stmt': 'ALTER TABLE users ADD COLUMN bio VARCHAR(500)',
            'description': 'User bio/about section',
        },
        {
            'table': 'users',
            'column': 'website',
            'stmt': 'ALTER TABLE users ADD COLUMN website VARCHAR(200)',
            'description': 'User personal website',
        },
        {
            'table': 'users',
            'column': 'avatar_url',
            'stmt': 'ALTER TABLE users ADD COLUMN avatar_url VARCHAR(500)',
            'description': 'User avatar image URL',
        },
        {
            'table': 'users',
            'column': 'gmail_contact',
            'stmt': 'ALTER TABLE users ADD COLUMN gmail_contact VARCHAR(255)',
            'description': 'User Gmail contact',
        },
        # Scenario metadata
        {
            'table': 'scenarios',
            'column': 'scenario_type',
            'stmt': "ALTER TABLE scenarios ADD COLUMN scenario_type VARCHAR(50) DEFAULT 'debugging'",
            'description': 'Type of scenario (debugging, optimization, bug_fix)',
        },
        {
            'table': 'scenarios',
            'column': 'time_limit',
            'stmt': 'ALTER TABLE scenarios ADD COLUMN time_limit INTEGER',
            'description': 'Time limit in seconds for timed scenarios',
        },
    ]
    
    # Track successes and failures for logging
    successful_migrations = []
    skipped_migrations = []
    failed_migrations = []
    
    # Execute each migration
    for migration in migrations_to_apply:
        try:
            op.execute(migration['stmt'])
            logger.info(
                f"✓ Migration succeeded: {migration['table']}.{migration['column']} "
                f"({migration['description']})"
            )
            successful_migrations.append(f"{migration['table']}.{migration['column']}")
        except sa.exc.OperationalError as e:
            error_msg = str(e).lower()
            # Check if column already exists (common, not an error)
            if 'already exists' in error_msg or 'duplicate' in error_msg:
                logger.info(
                    f"⊗ Column already exists: {migration['table']}.{migration['column']}"
                )
                skipped_migrations.append(f"{migration['table']}.{migration['column']}")
            else:
                # Real error: log and re-raise
                logger.error(
                    f"✗ Migration FAILED: {migration['table']}.{migration['column']} - {e}"
                )
                failed_migrations.append({
                    'item': f"{migration['table']}.{migration['column']}",
                    'error': str(e)
                })
                raise
        except sa.exc.ProgrammingError as e:
            # Programming error (syntax, permissions, etc)
            logger.warning(
                f"⚠ Skipped: {migration['table']}.{migration['column']} (permissions or syntax issue) - {e}"
            )
            skipped_migrations.append(f"{migration['table']}.{migration['column']}")
        except Exception as e:
            # Unexpected error
            logger.error(
                f"✗ Unexpected error: {migration['table']}.{migration['column']} - {type(e).__name__}: {e}"
            )
            failed_migrations.append({
                'item': f"{migration['table']}.{migration['column']}",
                'error': f"{type(e).__name__}: {str(e)}"
            })
            raise
    
    # Summary logging
    logger.info(f"\n{'='*60}")
    logger.info(f"MIGRATION SUMMARY")
    logger.info(f"{'='*60}")
    logger.info(f"✓ Successful: {len(successful_migrations)}")
    if successful_migrations:
        for item in successful_migrations:
            logger.info(f"  - {item}")
    
    logger.info(f"⊗ Skipped (already exist): {len(skipped_migrations)}")
    if skipped_migrations:
        for item in skipped_migrations:
            logger.info(f"  - {item}")
    
    if failed_migrations:
        logger.info(f"✗ Failed: {len(failed_migrations)}")
        for item in failed_migrations:
            logger.info(f"  - {item['item']}: {item['error']}")
        raise RuntimeError(f"Migration failed: {len(failed_migrations)} columns could not be added")
    
    logger.info(f"{'='*60}\n")


def downgrade() -> None:
    """
    Rollback: Remove columns added by this migration.
    
    WARNING: This will drop user data associated with these columns.
    Only use this in development or if absolutely necessary.
    """
    
    columns_to_drop = [
        ('user_progress', 'hints_used'),
        ('users', 'github'),
        ('users', 'linkedin'),
        ('users', 'full_name'),
        ('users', 'phone'),
        ('users', 'location'),
        ('users', 'occupation'),
        ('users', 'company'),
        ('users', 'bio'),
        ('users', 'website'),
        ('users', 'avatar_url'),
        ('users', 'gmail_contact'),
        ('scenarios', 'scenario_type'),
        ('scenarios', 'time_limit'),
    ]
    
    logger.info("⚠ DOWNGRADING: Removing columns added by 20260407_001")
    logger.warning("This will DELETE all data in these columns!")
    
    for table, column in columns_to_drop:
        try:
            op.drop_column(table, column)
            logger.info(f"✓ Dropped: {table}.{column}")
        except Exception as e:
            logger.warning(f"⚠ Could not drop {table}.{column}: {e}")
