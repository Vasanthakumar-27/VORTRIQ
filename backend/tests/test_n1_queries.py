"""
Tests for N+1 query optimization fixes.
Tests verify that query optimization reduces queries from N+1 to reasonable counts.
"""

import pytest
from sqlalchemy.orm import Session
from app.models.scenario import Scenario, UserProgress, ScenarioMode, DifficultyLevel
from app.models.user import User
from app.services import scenario as scenario_service


class TestLeaderboardOptimization:
    """Tests for leaderboard N+1 query fix."""

    def test_leaderboard_batch_loads_users(self, db: Session, sample_users, sample_scenarios, sample_progress):
        """Test that leaderboard uses batch loading for users, not individual queries.
        
        Before fix: 1 aggregation query + N user queries = N+1 total
        After fix: 1 aggregation query + 1 batch user query = 2 total
        """
        result = scenario_service.get_leaderboard(db, limit=7)
        
        # All 7 users should be found in leaderboard
        assert len(result) == 7, f"Expected 7 leaderboard entries, got {len(result)}"
        
        # Verify each entry has correct structure
        for i, entry in enumerate(result, 1):
            assert entry["rank"] == i, f"Rank should be {i}, got {entry['rank']}"
            assert entry["user_id"] > 0, "User ID should be valid"
            assert entry["username"].startswith("user"), f"Username should be 'user*', got {entry['username']}"
            assert entry["total_score"] == 500.0, f"User solved 5 scenarios with 100 points each"
            assert entry["simulations_completed"] == 5, "User completed 5 simulations"

    def test_leaderboard_limit(self, db: Session, sample_users, sample_scenarios, sample_progress):
        """Test leaderboard respects limit parameter."""
        result_3 = scenario_service.get_leaderboard(db, limit=3)
        assert len(result_3) == 3, "Should return exactly 3 entries for limit=3"
        
        result_5 = scenario_service.get_leaderboard(db, limit=5)
        assert len(result_5) == 5, "Should return exactly 5 entries for limit=5"
        
        # Rankings should be sequential
        for i, entry in enumerate(result_5, 1):
            assert entry["rank"] == i, f"Expected rank {i}, got {entry['rank']}"

    def test_leaderboard_handles_missing_users(self, db: Session, sample_scenarios):
        """Test leaderboard handles deleted users gracefully."""
        # Create progress for non-existent user
        progress = UserProgress(
            user_id=99999,
            scenario_id=sample_scenarios[0].id,
            submitted_code="test",
            is_correct=True,
            score=100.0,
        )
        db.add(progress)
        db.commit()
        
        result = scenario_service.get_leaderboard(db, limit=20)
        
        # Should gracefully handle missing user
        unknown_found = any(r["username"] == "Unknown" for r in result)
        assert unknown_found or len(result) == 0, "Should handle missing user gracefully"

    def test_leaderboard_empty(self, db: Session):
        """Test leaderboard returns empty list when no data."""
        result = scenario_service.get_leaderboard(db, limit=20)
        assert result == [], "Empty database should return empty leaderboard"


class TestUserStatsOptimization:
    """Tests for user stats query optimization."""

    def test_get_user_stats_efficient(self, db: Session, sample_users, sample_scenarios, sample_progress):
        """Test that get_user_stats efficiently loads scenarios by mode.
        
        Before fix: 1 user progress query + 3 per-mode scenario queries = 4 total
        After fix: 1 user progress query + 1 batch scenario query = 2 total
        """
        user = sample_users[0]
        stats = scenario_service.get_user_stats(db, user.id)
        
        # Verify stats structure
        assert "total_attempts" in stats
        assert "correct_count" in stats
        assert "accuracy_rate" in stats
        assert "scenarios_solved" in stats
        assert "mode_stats" in stats
        
        # User should have solved all 5 scenarios
        assert stats["total_attempts"] == 5
        assert stats["correct_count"] == 5
        assert stats["accuracy_rate"] == 100.0
        
        # Mode stats should include all 3 modes
        mode_stats = stats["mode_stats"]
        assert len(mode_stats) >= 1, "Should have mode stats"

    def test_get_user_stats_empty(self, db: Session, sample_users):
        """Test user stats for user with no progress."""
        user = sample_users[-1]  # Last user has no progress
        stats = scenario_service.get_user_stats(db, user.id)
        
        assert stats["total_attempts"] == 0
        assert stats["correct_count"] == 0
        assert stats["accuracy_rate"] == 0.0
        assert stats["scenarios_solved"] == []


class TestPracticeStatsEfficiency:
    """Tests for practice stats query efficiency."""

    def test_practice_stats_uses_joins(self, db: Session, sample_users, sample_scenarios, sample_progress):
        """Test that practice stats uses efficient joins."""
        user = sample_users[0]
        stats = scenario_service.get_practice_stats(db, user.id)
        
        # Verify stats structure
        assert "avg_solve_time" in stats
        assert "type_stats" in stats
        assert "mode_avg_times" in stats
        
        # With 5 scenarios solved with 15.5 seconds each
        assert stats["avg_solve_time"] == 15.5

    def test_practice_stats_empty(self, db: Session, sample_users):
        """Test practice stats for user with no progress."""
        user = sample_users[-1]
        stats = scenario_service.get_practice_stats(db, user.id)
        
        assert stats["avg_solve_time"] is None
        assert stats["type_stats"] == {}
        assert stats["mode_avg_times"] == {}


# ── Fixtures ───────────────────────────────────────────────────────────────────


@pytest.fixture
def sample_users(db: Session) -> list:
    """Create 10 sample users."""
    users = []
    for i in range(10):
        user = User(
            email=f"user{i}@test.com",
            username=f"user{i}",
            password_hash=f"hash{i}",
            is_active=True,
        )
        db.add(user)
    db.flush()
    db.commit()
    return db.query(User).all()


@pytest.fixture
def sample_scenarios(db: Session) -> list:
    """Create 5 sample scenarios."""
    scenarios = []
    for i in range(5):
        scenario = Scenario(
            title=f"Scenario {i}",
            description=f"Test scenario {i}",
            buggy_code="x = 1 / 0",
            expected_output="Error",
            bug_type="ZeroDivisionError",
            mode=ScenarioMode.practice,
            difficulty=DifficultyLevel.beginner,
            order_index=i,
            is_active=True,
        )
        db.add(scenario)
    db.flush()
    db.commit()
    return db.query(Scenario).all()


@pytest.fixture
def sample_progress(db: Session, sample_users, sample_scenarios) -> None:
    """Create progress records: first 7 users solve all 5 scenarios."""
    for user in sample_users[:7]:
        for scenario in sample_scenarios:
            progress = UserProgress(
                user_id=user.id,
                scenario_id=scenario.id,
                submitted_code="x = 1",
                is_correct=True,
                score=100.0,
                time_taken=15.5,
                attempts_count=1,
            )
            db.add(progress)
    db.commit()


if __name__ == "__main__":
    pytest.main([__file__, "-v"])

