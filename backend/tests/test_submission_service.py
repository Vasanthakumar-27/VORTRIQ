"""
Test suite for Submission Service — validates on-demand scenario data fetching.

After 20260408_001 migration, scenario_title and scenario_mode are no longer
stored denormalized in user_submissions. This test suite validates that:
1. record_submission still works (backward compatible parameters, but ignores scenario_title/mode)
2. get_user_submissions fetches current scenario data on-demand from scenarios table
3. Stale denormalized data is never returned (scenarios are updated, submissions reflect current state)
"""

import pytest
from datetime import datetime
from sqlalchemy.orm import Session

from app.models.user import User
from app.models.scenario import Scenario, ScenarioMode, DifficultyLevel
from app.models.submission import UserSubmission
from app.services import submission_service


@pytest.fixture
def setup_test_data(db: Session):
    """Create test user and scenarios."""
    # Create test user
    user = User(
        email="testuser@example.com",
        username="testuser",
        hashed_password="fake_hash",
        is_active=True,
        is_admin=False,
    )
    db.add(user)
    db.flush()
    
    # Create scenario 1
    scenario1 = Scenario(
        id=1,
        title="Debug Off-by-One Error",
        description="Fix the off-by-one error in loop",
        buggy_code="for i in range(10):\n    print(i)",
        expected_output="0\n1\n2\n3\n4\n5\n6\n7\n8\n9\n",
        bug_type="OffByOneError",
        mode=ScenarioMode.learning,
        difficulty=DifficultyLevel.beginner,
    )
    db.add(scenario1)
    db.flush()
    
    # Create scenario 2 (will be updated later in tests)
    scenario2 = Scenario(
        id=2,
        title="Original Scenario Title",
        description="Test scenario for update",
        buggy_code="x = 1 / 0",
        expected_output="Error: ZeroDivisionError",
        bug_type="ZeroDivisionError",
        mode=ScenarioMode.practice,
        difficulty=DifficultyLevel.intermediate,
    )
    db.add(scenario2)
    db.commit()
    
    return user, scenario1, scenario2


def test_record_submission_ignores_denormalized_params(db: Session, setup_test_data):
    """
    Verify that record_submission accepts scenario_title/mode params
    (for backward compatibility) but does NOT store them.
    
    This is intentional - we're moving to on-demand fetching.
    """
    user, scenario1, _ = setup_test_data
    
    # Call record_submission with scenario_title and scenario_mode
    sub = submission_service.record_submission(
        db,
        user_id=user.id,
        scenario_id=scenario1.id,
        scenario_title="STALE_TITLE",        # This should NOT be stored
        scenario_mode="STALE_MODE",          # This should NOT be stored
        language="python",
        code="print('hello')",
        passed=True,
        score=100.0,
        execution_time=0.5,
        attempts_count=1,
        hints_used=0,
    )
    
    # Refresh to get DB values
    db.refresh(sub)
    
    # Verify denormalized fields are NOT stored (after migration 20260408_001)
    # These columns should not exist in the table anymore
    assert not hasattr(sub, 'scenario_title') or sub.scenario_title is None
    assert not hasattr(sub, 'scenario_mode') or sub.scenario_mode is None
    
    # But the FK should be stored correctly
    assert sub.scenario_id == scenario1.id
    assert sub.user_id == user.id
    assert sub.language == "python"


def test_get_user_submissions_fetches_current_scenario_data(db: Session, setup_test_data):
    """
    Verify that get_user_submissions enriches submissions with CURRENT
    scenario data from the scenarios table, not stale denormalized data.
    """
    user, scenario1, scenario2 = setup_test_data
    
    # Record a submission against scenario1
    sub_record = submission_service.record_submission(
        db,
        user_id=user.id,
        scenario_id=scenario1.id,
        scenario_title="OLD_TITLE",          # Ignored
        scenario_mode="OLD_MODE",            # Ignored
        language="python",
        code="print('test')",
        passed=True,
        score=100.0,
        execution_time=0.3,
        attempts_count=1,
        hints_used=0,
    )
    
    # Retrieve submissions with enrichment
    enriched_subs, total = submission_service.get_user_submissions(db, user.id)
    
    assert total == 1
    assert len(enriched_subs) == 1
    
    sub, scenario_title, scenario_mode = enriched_subs[0]
    
    # Verify enriched data matches CURRENT scenario state
    assert scenario_title == "Debug Off-by-One Error"  # Current value, not OLD_TITLE
    assert scenario_mode == "learning"  # Current value, not OLD_MODE


def test_scenario_update_reflected_in_submissions_history(db: Session, setup_test_data):
    """
    Verify that when a scenario is updated, the submission history
    automatically reflects the CURRENT scenario state (on-demand fetch),
    not stale denormalized data.
    
    This is the key benefit of denormalization fix.
    """
    user, _, scenario2 = setup_test_data
    
    # Record submission against scenario2 (title = "Original Scenario Title")
    sub_record = submission_service.record_submission(
        db,
        user_id=user.id,
        scenario_id=scenario2.id,
        scenario_title="Original Scenario Title",  # Would be stored if denormalized
        scenario_mode="practice",                  # Would be stored if denormalized
        language="python",
        code="x = 1 / 0",
        passed=False,
        score=0.0,
        execution_time=0.2,
        attempts_count=1,
        hints_used=1,
    )
    
    # Retrieve submission - it should show original title
    enriched_subs, total = submission_service.get_user_submissions(db, user.id)
    sub, title, mode = enriched_subs[0]
    assert title == "Original Scenario Title"
    assert mode == "practice"
    
    # NOW: Update the scenario (simulates admin editing)
    scenario2.title = "Updated Scenario Title"
    scenario2.mode = ScenarioMode.challenge
    db.commit()
    
    # Retrieve submission again - it should NOW show UPDATED title (on-demand fetch!)
    enriched_subs2, total2 = submission_service.get_user_submissions(db, user.id)
    sub2, title2, mode2 = enriched_subs2[0]
    
    # THIS is the key difference from denormalized approach:
    # ✓ Denormalized would show: "Original Scenario Title" (stale)
    # ✓ On-demand fetch shows: "Updated Scenario Title" (current)
    assert title2 == "Updated Scenario Title"
    assert mode2 == "challenge"


def test_submission_with_deleted_scenario_handles_gracefully(db: Session, setup_test_data):
    """
    Verify that if a scenario is deleted (scenario_id becomes NULL due to CASCADE),
    submission history handles it gracefully with None values.
    """
    user, scenario1, _ = setup_test_data
    
    # Record submission
    submission_service.record_submission(
        db,
        user_id=user.id,
        scenario_id=scenario1.id,
        scenario_title="Test",
        scenario_mode="learning",
        language="python",
        code="test",
        passed=True,
        score=100.0,
        execution_time=0.1,
        attempts_count=1,
        hints_used=0,
    )
    
    # Delete the scenario (on_delete=SET NULL will set scenario_id to NULL)
    db.delete(scenario1)
    db.commit()
    
    # Retrieve submissions - should handle missing scenario gracefully
    enriched_subs, total = submission_service.get_user_submissions(db, user.id)
    sub, scenario_title, scenario_mode = enriched_subs[0]
    
    # Should gracefully handle NULL scenario_id
    assert sub.scenario_id is None
    assert scenario_title is None
    assert scenario_mode is None


def test_submission_with_none_scenario_id(db: Session, setup_test_data):
    """
    Verify that submissions recorded without a scenario_id (edge case)
    are handled gracefully.
    """
    user, _, _ = setup_test_data
    
    # Record submission with NO scenario_id
    submission_service.record_submission(
        db,
        user_id=user.id,
        scenario_id=None,  # Edge case: no scenario
        scenario_title=None,
        scenario_mode=None,
        language="python",
        code="abandoned code",
        passed=False,
        score=None,
        execution_time=0.0,
        attempts_count=0,
        hints_used=0,
    )
    
    # Retrieve submissions
    enriched_subs, total = submission_service.get_user_submissions(db, user.id)
    sub, scenario_title, scenario_mode = enriched_subs[0]
    
    # Should handle None scenario_id gracefully
    assert sub.scenario_id is None
    assert scenario_title is None
    assert scenario_mode is None


def test_pagination_with_enrichment(db: Session, setup_test_data):
    """
    Verify that pagination works correctly with enriched data.
    """
    user, scenario1, scenario2 = setup_test_data
    
    # Record 5 submissions
    for i in range(5):
        submission_service.record_submission(
            db,
            user_id=user.id,
            scenario_id=scenario1.id if i % 2 == 0 else scenario2.id,
            scenario_title="ignored",
            scenario_mode="ignored",
            language="python",
            code=f"code_{i}",
            passed=i > 2,
            score=100.0 if i > 2 else 0.0,
            execution_time=0.1 * (i + 1),
            attempts_count=i + 1,
            hints_used=i,
        )
    
    # Test limit and offset
    enriched_subs1, total1 = submission_service.get_user_submissions(
        db, user.id, limit=2, offset=0
    )
    assert len(enriched_subs1) == 2
    assert total1 == 5
    
    enriched_subs2, total2 = submission_service.get_user_submissions(
        db, user.id, limit=2, offset=2
    )
    assert len(enriched_subs2) == 2
    assert total2 == 5
    
    # Verify enrichment works for all submissions
    for sub, title, mode in enriched_subs1:
        assert title is not None  # All have scenarios
        assert mode is not None


def test_enrichment_preserves_submission_data(db: Session, setup_test_data):
    """
    Verify that enrichment doesn't lose any submission data.
    All original submission fields should still be accessible.
    """
    user, scenario1, _ = setup_test_data
    
    submission_service.record_submission(
        db,
        user_id=user.id,
        scenario_id=scenario1.id,
        scenario_title="ignored",
        scenario_mode="ignored",
        language="javascript",
        code="console.log('test')",
        passed=True,
        score=95.5,
        execution_time=1.23,
        attempts_count=3,
        hints_used=2,
    )
    
    enriched_subs, _ = submission_service.get_user_submissions(db, user.id)
    sub, _, _ = enriched_subs[0]
    
    # Verify all submission fields preserved
    assert sub.user_id == user.id
    assert sub.scenario_id == scenario1.id
    assert sub.language == "javascript"
    assert sub.passed is True
    assert sub.score == 95.5
    assert sub.execution_time == 1.23
    assert sub.attempts_count == 3
    assert sub.hints_used == 2
    assert sub.code_snippet == "console.log('test')"
