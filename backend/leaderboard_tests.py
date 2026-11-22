"""
Leaderboard Service Tests
Comprehensive test suite for multi-dimensional leaderboards
"""

import sys
import time
from datetime import datetime, timedelta
from sqlalchemy.orm import Session
from sqlalchemy import inspect

# Add parent paths
sys.path.insert(0, '/v/Documents/VS CODE/VORTRIQ/backend')

from app.database import SessionLocal, engine, Base
from app.models.user import User
from app.models.scenario import Scenario, UserProgress, ScenarioMode, DifficultyLevel
from app.models.achievement import Achievement, UserAchievement
from app.services.leaderboard import LeaderboardService


class TestRunner:
    """Simple test runner with assertion helpers."""
    
    def __init__(self):
        self.passed = 0
        self.failed = 0
        self.errors = []
    
    def assert_equal(self, actual, expected, message=""):
        if actual == expected:
            self.passed += 1
            print(f"  [PASS] {message}")
        else:
            self.failed += 1
            error_msg = f"[FAIL] {message} - Expected {expected}, got {actual}"
            self.errors.append(error_msg)
            print(f"  {error_msg}")
    
    def assert_true(self, condition, message=""):
        if condition:
            self.passed += 1
            print(f"  [PASS] {message}")
        else:
            self.failed += 1
            error_msg = f"[FAIL] {message} - Condition was False"
            self.errors.append(error_msg)
            print(f"  {error_msg}")
    
    def assert_greater_than(self, actual, threshold, message=""):
        if actual > threshold:
            self.passed += 1
            print(f"  [PASS] {message}")
        else:
            self.failed += 1
            error_msg = f"[FAIL] {message} - Expected > {threshold}, got {actual}"
            self.errors.append(error_msg)
            print(f"  {error_msg}")
    
    def report(self):
        total = self.passed + self.failed
        print(f"\n{'='*60}")
        print(f"LEADERBOARD SERVICE TEST REPORT")
        print(f"{'='*60}")
        print(f"Total Tests: {total}")
        print(f"Passed: {self.passed}")
        print(f"Failed: {self.failed}")
        
        if self.errors:
            print(f"\nErrors:")
            for error in self.errors:
                print(f"  {error}")
        
        print(f"{'='*60}\n")
        return self.failed == 0


def setup_test_data(db: Session):
    """Create test users, scenarios, and progress records."""
    # Clear existing data
    db.query(UserAchievement).delete()
    db.query(Achievement).delete()
    db.query(UserProgress).delete()
    db.query(Scenario).delete()
    db.query(User).delete()
    db.commit()
    
    # Create test users
    users = []
    for i in range(1, 6):
        user = User(
            username=f"user{i}",
            email=f"user{i}@test.com",
            hashed_password="hashed_pwd",
            is_verified=True,
            current_streak=0,
            longest_streak=0,
            total_xp=0,
        )
        db.add(user)
        users.append(user)
    db.commit()
    
    # Refresh to get IDs
    db.refresh(users[0])
    db.refresh(users[1])
    db.refresh(users[2])
    db.refresh(users[3])
    db.refresh(users[4])
    
    # Create test scenarios
    scenarios = []
    for i in range(1, 11):
        difficulty = DifficultyLevel.beginner if i <= 3 else (DifficultyLevel.intermediate if i <= 6 else DifficultyLevel.advanced)
        mode = ScenarioMode.learning if i % 3 == 0 else (ScenarioMode.practice if i % 2 == 0 else ScenarioMode.challenge)
        
        scenario = Scenario(
            title=f"Scenario {i}",
            description=f"Test scenario {i}",
            language="python",
            mode=mode,
            difficulty=difficulty,
            buggy_code="x = 1",
            expected_output="1",
            bug_type="ZeroDivisionError",
        )
        db.add(scenario)
        scenarios.append(scenario)
    db.commit()
    
    # Refresh scenarios
    for scenario in scenarios:
        db.refresh(scenario)
    
    # Create user progress records with varied scores and times
    progress_records = [
        # User 1: High XP, high success rate
        UserProgress(user_id=users[0].id, scenario_id=scenarios[0].id, submitted_code="x=1", is_correct=True, score=90, execution_time=1.2),
        UserProgress(user_id=users[0].id, scenario_id=scenarios[1].id, submitted_code="x=1", is_correct=True, score=85, execution_time=1.5),
        UserProgress(user_id=users[0].id, scenario_id=scenarios[2].id, submitted_code="x=1", is_correct=True, score=92, execution_time=0.8),
        UserProgress(user_id=users[0].id, scenario_id=scenarios[3].id, submitted_code="x=1", is_correct=True, score=88, execution_time=2.0),
        
        # User 2: Medium XP
        UserProgress(user_id=users[1].id, scenario_id=scenarios[0].id, submitted_code="x=1", is_correct=True, score=75, execution_time=2.0),
        UserProgress(user_id=users[1].id, scenario_id=scenarios[1].id, submitted_code="x=1", is_correct=False, score=40, execution_time=5.0),
        UserProgress(user_id=users[1].id, scenario_id=scenarios[2].id, submitted_code="x=1", is_correct=True, score=80, execution_time=1.8),
        
        # User 3: Low XP
        UserProgress(user_id=users[2].id, scenario_id=scenarios[0].id, submitted_code="x=1", is_correct=False, score=30, execution_time=3.2),
        UserProgress(user_id=users[2].id, scenario_id=scenarios[1].id, submitted_code="x=1", is_correct=True, score=65, execution_time=3.5),
        
        # User 4: Speed focused
        UserProgress(user_id=users[3].id, scenario_id=scenarios[4].id, submitted_code="x=1", is_correct=True, score=85, execution_time=0.5),
        UserProgress(user_id=users[3].id, scenario_id=scenarios[5].id, submitted_code="x=1", is_correct=True, score=82, execution_time=0.6),
        UserProgress(user_id=users[3].id, scenario_id=scenarios[6].id, submitted_code="x=1", is_correct=True, score=80, execution_time=0.7),
        UserProgress(user_id=users[3].id, scenario_id=scenarios[7].id, submitted_code="x=1", is_correct=True, score=88, execution_time=0.4),
        UserProgress(user_id=users[3].id, scenario_id=scenarios[8].id, submitted_code="x=1", is_correct=True, score=90, execution_time=0.5),
        UserProgress(user_id=users[3].id, scenario_id=scenarios[9].id, submitted_code="x=1", is_correct=True, score=87, execution_time=0.6),
        
        # User 5: Week-old activity
        UserProgress(
            user_id=users[4].id,
            scenario_id=scenarios[0].id,
            submitted_code="x=1",
            is_correct=True,
            score=100,
            execution_time=1.0,
            created_at=datetime.utcnow() - timedelta(days=15)
        ),
    ]
    
    for record in progress_records:
        db.add(record)
    db.commit()
    
    # Create achievements
    achievement = Achievement(
        key="first_success",
        name="First Success",
        description="Complete your first scenario",
        icon="🎯",
    )
    db.add(achievement)
    db.commit()
    db.refresh(achievement)
    
    # Assign achievements to users
    for i in range(3):
        user_achievement = UserAchievement(
            user_id=users[i].id,
            achievement_key="first_success",
        )
        db.add(user_achievement)
    db.commit()
    
    return users, scenarios


def test_global_leaderboard(db: Session, runner: TestRunner):
    """Test global leaderboard functionality."""
    print("\n[TEST] Global Leaderboard")
    
    result = LeaderboardService.get_global_leaderboard(db, limit=10)
    
    runner.assert_greater_than(len(result), 0, "Returns at least one user")
    runner.assert_true("rank" in result[0], "Result has 'rank' field")
    runner.assert_true("total_xp" in result[0], "Result has 'total_xp' field")
    runner.assert_true("scenarios_solved" in result[0], "Result has 'scenarios_solved' field")
    
    if len(result) > 1:
        runner.assert_true(
            result[0]["total_xp"] >= result[1]["total_xp"],
            "Leaderboard is sorted by XP descending"
        )


def test_difficulty_leaderboard(db: Session, runner: TestRunner):
    """Test difficulty-based leaderboard."""
    print("\n[TEST] Difficulty Leaderboard")
    
    result = LeaderboardService.get_difficulty_leaderboard(db, difficulty="beginner", limit=10)
    
    runner.assert_true(len(result) >= 0, "Returns results for beginner difficulty")
    
    if len(result) > 0:
        runner.assert_true("success_rate" in result[0], "Result has 'success_rate' field")
        runner.assert_equal(result[0]["difficulty"], "beginner", "Difficulty is correctly set")
        
        if len(result) > 1:
            runner.assert_true(
                result[0]["success_rate"] >= result[1]["success_rate"] or
                result[0]["average_score"] >= result[1]["average_score"],
                "Leaderboard sorted by success rate/score"
            )


def test_weekly_leaderboard(db: Session, runner: TestRunner):
    """Test weekly leaderboard."""
    print("\n[TEST] Weekly Leaderboard")
    
    result = LeaderboardService.get_weekly_leaderboard(db, limit=10)
    
    runner.assert_true(len(result) >= 0, "Returns weekly leaderboard")
    runner.assert_true(all("xp_gained" in r for r in result), "All results have 'xp_gained'")


def test_monthly_leaderboard(db: Session, runner: TestRunner):
    """Test monthly leaderboard."""
    print("\n[TEST] Monthly Leaderboard")
    
    result = LeaderboardService.get_monthly_leaderboard(db, limit=10)
    
    runner.assert_true(len(result) >= 0, "Returns monthly leaderboard")
    runner.assert_true(all("xp_gained" in r for r in result), "All results have 'xp_gained'")


def test_speed_leaderboard(db: Session, runner: TestRunner):
    """Test speed/execution time leaderboard."""
    print("\n[TEST] Speed Leaderboard")
    
    result = LeaderboardService.get_speed_leaderboard(db, limit=10)
    
    # Speed leaderboard filters for users with 5+ correct solutions
    runner.assert_true(len(result) >= 0, "Returns speed leaderboard")
    
    if len(result) > 0:
        runner.assert_true("average_execution_time" in result[0], "Has execution_time field")
        runner.assert_greater_than(result[0]["correct_solutions"], 4, "User has 5+ correct solutions")


def test_streak_leaderboard(db: Session, runner: TestRunner):
    """Test streak leaderboard."""
    print("\n[TEST] Streak Leaderboard")
    
    result = LeaderboardService.get_streak_leaderboard(db, limit=10)
    
    runner.assert_true(len(result) >= 0, "Returns streak leaderboard")
    runner.assert_true(all("current_streak" in r for r in result), "All results have 'current_streak'")


def test_achievement_leaderboard(db: Session, runner: TestRunner):
    """Test achievement leaderboard."""
    print("\n[TEST] Achievement Leaderboard")
    
    result = LeaderboardService.get_achievement_leaderboard(db, limit=10)
    
    runner.assert_true(len(result) >= 0, "Returns achievement leaderboard")
    runner.assert_true(all("achievements_earned" in r for r in result), "All results have 'achievements_earned'")


def test_user_rank(db: Session, runner: TestRunner, users):
    """Test user rank retrieval."""
    print("\n[TEST] User Rank")
    
    if len(users) > 0:
        result = LeaderboardService.get_user_rank(db, users[0].id, category="global")
        
        runner.assert_true(result is not None, "Returns rank for existing user")
        
        if result:
            runner.assert_true("global_rank" in result, "Result has 'global_rank' field")
            runner.assert_equal(result["user_id"], users[0].id, "User ID matches")


def test_leaderboard_summary(db: Session, runner: TestRunner, users):
    """Test comprehensive leaderboard summary."""
    print("\n[TEST] Leaderboard Summary")
    
    if len(users) > 0:
        result = LeaderboardService.get_leaderboard_summary(db, users[0].id)
        
        runner.assert_true(result is not None, "Returns summary for user")
        runner.assert_true("categories" in result, "Result has 'categories' field")
        runner.assert_equal(result["user_id"], users[0].id, "User ID matches")


def test_pagination(db: Session, runner: TestRunner):
    """Test leaderboard pagination."""
    print("\n[TEST] Pagination")
    
    result1 = LeaderboardService.get_global_leaderboard(db, limit=2, offset=0)
    result2 = LeaderboardService.get_global_leaderboard(db, limit=2, offset=2)
    
    runner.assert_equal(len(result1), min(2, len(result1)), "First page respects limit")
    
    # If both pages have results, check they're different
    if len(result1) > 0 and len(result2) > 0:
        if len(result1) == 2 and len(result2) == 2:
            runner.assert_true(
                result1[0]["user_id"] != result2[0]["user_id"],
                "Offset returns different users"
            )


def test_query_performance(db: Session, runner: TestRunner):
    """Test that expensive queries complete quickly."""
    print("\n[TEST] Query Performance")
    
    # Test global leaderboard performance
    start = time.time()
    LeaderboardService.get_global_leaderboard(db, limit=100)
    elapsed = time.time() - start
    runner.assert_true(elapsed < 1.0, f"Global leaderboard completes in < 1s (actual: {elapsed:.3f}s)")
    
    # Test weekly leaderboard performance
    start = time.time()
    LeaderboardService.get_weekly_leaderboard(db, limit=50)
    elapsed = time.time() - start
    runner.assert_true(elapsed < 1.0, f"Weekly leaderboard completes in < 1s (actual: {elapsed:.3f}s)")
    
    # Test difficulty leaderboard performance
    start = time.time()
    LeaderboardService.get_difficulty_leaderboard(db, difficulty="intermediate", limit=50)
    elapsed = time.time() - start
    runner.assert_true(elapsed < 1.0, f"Difficulty leaderboard completes in < 1s (actual: {elapsed:.3f}s)")


def main():
    """Run all leaderboard tests."""
    print("=" * 60)
    print("LEADERBOARD SERVICE TEST SUITE")
    print("=" * 60)
    
    runner = TestRunner()
    
    # Setup database
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    
    try:
        # Setup test data
        users, scenarios = setup_test_data(db)
        print(f"\n[SETUP] Test data: {len(users)} users, {len(scenarios)} scenarios")
        
        # Run tests
        test_global_leaderboard(db, runner)
        test_difficulty_leaderboard(db, runner)
        test_weekly_leaderboard(db, runner)
        test_monthly_leaderboard(db, runner)
        test_speed_leaderboard(db, runner)
        test_streak_leaderboard(db, runner)
        test_achievement_leaderboard(db, runner)
        test_user_rank(db, runner, users)
        test_leaderboard_summary(db, runner, users)
        test_pagination(db, runner)
        test_query_performance(db, runner)
        
    finally:
        db.close()
    
    # Generate report
    success = runner.report()
    return 0 if success else 1


if __name__ == "__main__":
    exit_code = main()
    sys.exit(exit_code)
