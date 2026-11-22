"""
Comprehensive Backend Test Suite - VORTRIQ Platform
Tests: Learning Paths, Progress Tracking, Recommendations, Leaderboards
"""

import sys
import json
from datetime import datetime, timedelta
sys.path.insert(0, 'backend')

from app.database import SessionLocal
from app.models.user import User
from app.models.scenario import Scenario, ScenarioMode, DifficultyLevel, UserProgress
from app.models.learning_path import LearningPath, user_learning_paths, learning_path_scenarios
from app.services.learning_path import LearningPathService
from app.services.progress_tracking import ProgressTrackingService


class TestRunner:
    def __init__(self):
        self.passed = 0
        self.failed = 0
        self.db = SessionLocal()
    
    def assert_equal(self, actual, expected, msg=""):
        if actual != expected:
            raise AssertionError(f"{msg}: expected {expected}, got {actual}")
    
    def assert_true(self, condition, msg=""):
        if not condition:
            raise AssertionError(msg)
    
    def assert_is_none(self, value, msg=""):
        if value is not None:
            raise AssertionError(f"{msg}: expected None, got {value}")
    
    def assert_greater_than(self, actual, lower_bound, msg=""):
        if actual <= lower_bound:
            raise AssertionError(f"{msg}: expected > {lower_bound}, got {actual}")
    
    def run_test(self, test_name, test_func):
        try:
            test_func()
            self.passed += 1
            print(f"  ✅ {test_name}")
            return True
        except Exception as e:
            self.failed += 1
            print(f"  ❌ {test_name}: {e}")
            import traceback
            traceback.print_exc()
            return False
    
    def cleanup(self):
        self.db.close()


def test_learning_path_service(runner):
    """Test LearningPathService CRUD operations."""
    print("\n=== LEARNING PATH SERVICE TESTS ===")
    
    # Test: Get all active paths
    def test_list_paths():
        paths = LearningPathService.list_active_paths(runner.db)
        runner.assert_greater_than(len(paths), 0, "Should have active paths")
    
    runner.run_test("List active paths", test_list_paths)
    
    # Test: Get specific path
    def test_get_path():
        paths = LearningPathService.list_active_paths(runner.db)
        if paths:
            path = LearningPathService.get_path_by_id(runner.db, paths[0].id)
            runner.assert_true(path is not None, "Should retrieve path")
            runner.assert_greater_than(len(path.scenarios), 0, "Path should have scenarios")
    
    runner.run_test("Get path by ID with scenarios", test_get_path)
    
    # Test: User enrollment
    def test_enroll_user():
        paths = LearningPathService.list_active_paths(runner.db)
        if paths:
            # Create test user if needed
            user = runner.db.query(User).first()
            if not user:
                user = User(
                    username="test_user",
                    email="test@example.com",
                    hashed_password="test_hash",
                    is_active=True,
                    is_verified=True
                )
                runner.db.add(user)
                runner.db.commit()
            
            success = LearningPathService.enroll_user(runner.db, user.id, paths[0].id)
            runner.assert_true(success, "Enrollment should succeed")
    
    runner.run_test("User enrollment in path", test_enroll_user)
    
    # Test: Get enrolled paths
    def test_get_enrolled():
        user = runner.db.query(User).first()
        if user:
            enrolled = LearningPathService.get_user_enrolled_paths(runner.db, user.id)
            runner.assert_true(isinstance(enrolled, list), "Should return list")
    
    runner.run_test("Get user enrolled paths", test_get_enrolled)


def test_progress_tracking_service(runner):
    """Test ProgressTrackingService analytics."""
    print("\n=== PROGRESS TRACKING SERVICE TESTS ===")
    
    user = runner.db.query(User).first()
    if not user:
        print("  ⚠️  No users in database - skipping user-specific tests")
        return
    
    user_id = user.id
    
    # Test: Overview
    def test_overview():
        overview = ProgressTrackingService.get_user_overview(runner.db, user_id)
        runner.assert_true("user_id" in overview, "Should have user_id")
        runner.assert_true("total_attempts" in overview, "Should have total_attempts")
        runner.assert_true("scenarios_solved" in overview, "Should have scenarios_solved")
    
    runner.run_test("User overview", test_overview)
    
    # Test: Progress by difficulty
    def test_by_difficulty():
        progress = ProgressTrackingService.get_progress_by_difficulty(runner.db, user_id)
        runner.assert_true(isinstance(progress, dict), "Should return dict")
        runner.assert_true("beginner" in progress, "Should have beginner key")
        for key in ["total_attempts", "solved", "success_rate"]:
            runner.assert_true(key in progress["beginner"], f"beginner should have {key}")
    
    runner.run_test("Progress by difficulty", test_by_difficulty)
    
    # Test: Progress by mode
    def test_by_mode():
        progress = ProgressTrackingService.get_progress_by_mode(runner.db, user_id)
        runner.assert_true(isinstance(progress, dict), "Should return dict")
        runner.assert_true("learning" in progress, "Should have learning key")
        runner.assert_true("success_rate" in progress["learning"], "Should have success_rate")
    
    runner.run_test("Progress by mode", test_by_mode)
    
    # Test: Recent activity
    def test_recent_activity():
        activity = ProgressTrackingService.get_recent_activity(runner.db, user_id, 7)
        runner.assert_true(isinstance(activity, list), "Should return list")
    
    runner.run_test("Recent activity", test_recent_activity)
    
    # Test: Activity heatmap
    def test_heatmap():
        heatmap = ProgressTrackingService.get_activity_heatmap(runner.db, user_id, 30)
        runner.assert_true(isinstance(heatmap, dict), "Should return dict")
    
    runner.run_test("Activity heatmap", test_heatmap)
    
    # Test: Difficulty progression
    def test_progression():
        progression = ProgressTrackingService.compare_difficulty_progression(runner.db, user_id)
        runner.assert_true(isinstance(progression, dict), "Should return dict")
    
    runner.run_test("Difficulty progression", test_progression)
    
    # Test: Time stats
    def test_time_stats():
        stats = ProgressTrackingService.get_time_stats(runner.db, user_id)
        runner.assert_true("average_execution_time" in stats, "Should have avg time")
        runner.assert_true("total_solved_scenarios" in stats, "Should have solved count")
    
    runner.run_test("Time statistics", test_time_stats)


def test_data_integrity(runner):
    """Test data integrity and relationships."""
    print("\n=== DATA INTEGRITY TESTS ===")
    
    # Test: Scenario relationships
    def test_scenario_integrity():
        scenario = runner.db.query(Scenario).first()
        if scenario:
            runner.assert_true(scenario.mode is not None, "Scenario should have mode")
            runner.assert_true(scenario.difficulty is not None, "Scenario should have difficulty")
            runner.assert_true(len(scenario.title) > 0, "Scenario should have title")
    
    runner.run_test("Scenario data integrity", test_scenario_integrity)
    
    # Test: Learning path relationships
    def test_path_integrity():
        path = runner.db.query(LearningPath).first()
        if path:
            runner.assert_true(path.title is not None, "Path should have title")
            runner.assert_true(path.difficulty is not None, "Path should have difficulty")
            runner.assert_greater_than(len(path.scenarios), 0, "Path should have scenarios")
    
    runner.run_test("Learning path integrity", test_path_integrity)
    
    # Test: Scenario difficulty distribution
    def test_difficulty_distribution():
        difficulties = {
            "beginner": runner.db.query(Scenario).filter(Scenario.difficulty == DifficultyLevel.beginner).count(),
            "intermediate": runner.db.query(Scenario).filter(Scenario.difficulty == DifficultyLevel.intermediate).count(),
            "advanced": runner.db.query(Scenario).filter(Scenario.difficulty == DifficultyLevel.advanced).count(),
        }
        for diff, count in difficulties.items():
            runner.assert_greater_than(count, 0, f"Should have {diff} scenarios")
    
    runner.run_test("Difficulty distribution", test_difficulty_distribution)
    
    # Test: Scenario mode distribution
    def test_mode_distribution():
        modes = {
            "learning": runner.db.query(Scenario).filter(Scenario.mode == ScenarioMode.learning).count(),
            "practice": runner.db.query(Scenario).filter(Scenario.mode == ScenarioMode.practice).count(),
            "challenge": runner.db.query(Scenario).filter(Scenario.mode == ScenarioMode.challenge).count(),
        }
        runner.assert_greater_than(modes["learning"], 0, "Should have learning scenarios")
    
    runner.run_test("Mode distribution", test_mode_distribution)


def test_service_error_handling(runner):
    """Test error handling in services."""
    print("\n=== ERROR HANDLING TESTS ===")
    
    # Test: Invalid learning path ID
    def test_invalid_path():
        path = LearningPathService.get_path_by_id(runner.db, 999999)
        runner.assert_is_none(path, "Should return None for invalid path")
    
    runner.run_test("Invalid path ID returns None", test_invalid_path)
    
    # Test: Invalid user ID in progress
    def test_invalid_user_progress():
        result = LearningPathService.get_user_enrolled_paths(runner.db, 999999)
        runner.assert_true(isinstance(result, list), "Should return empty list for invalid user")
    
    runner.run_test("Invalid user returns empty list", test_invalid_user_progress)
    
    # Test: Invalid scenario in path
    def test_invalid_scenario_progress():
        user = runner.db.query(User).first()
        if user:
            result = ProgressTrackingService.get_scenario_progress(runner.db, user.id, 999999)
            runner.assert_is_none(result, "Should return None for invalid scenario")
    
    runner.run_test("Invalid scenario returns None", test_invalid_scenario_progress)


def test_query_performance(runner):
    """Test query performance and optimization."""
    print("\n=== QUERY PERFORMANCE TESTS ===")
    
    import time
    
    # Test: List paths is fast
    def test_list_paths_performance():
        start = time.time()
        paths = LearningPathService.list_active_paths(runner.db)
        elapsed = time.time() - start
        runner.assert_true(elapsed < 1.0, f"List paths should be < 1s, got {elapsed:.3f}s")
    
    runner.run_test("List paths < 1s", test_list_paths_performance)
    
    # Test: Get user overview is fast
    def test_overview_performance():
        user = runner.db.query(User).first()
        if user:
            start = time.time()
            overview = ProgressTrackingService.get_user_overview(runner.db, user.id)
            elapsed = time.time() - start
            runner.assert_true(elapsed < 0.5, f"Overview should be < 0.5s, got {elapsed:.3f}s")
    
    runner.run_test("User overview < 0.5s", test_overview_performance)
    
    # Test: Get difficulty progression is fast
    def test_progression_performance():
        user = runner.db.query(User).first()
        if user:
            start = time.time()
            prog = ProgressTrackingService.compare_difficulty_progression(runner.db, user.id)
            elapsed = time.time() - start
            runner.assert_true(elapsed < 0.5, f"Progression should be < 0.5s, got {elapsed:.3f}s")
    
    runner.run_test("Difficulty progression < 0.5s", test_progression_performance)


def main():
    print("\n" + "="*70)
    print("COMPREHENSIVE BACKEND TEST SUITE - VORTRIQ")
    print("="*70)
    
    runner = TestRunner()
    
    try:
        test_learning_path_service(runner)
        test_progress_tracking_service(runner)
        test_data_integrity(runner)
        test_service_error_handling(runner)
        test_query_performance(runner)
        
    finally:
        runner.cleanup()
    
    print("\n" + "="*70)
    print(f"RESULTS: {runner.passed} passed, {runner.failed} failed")
    print("="*70)
    
    if runner.failed == 0:
        print("\n✅ ALL TESTS PASSED")
        return 0
    else:
        print(f"\n❌ {runner.failed} test(s) failed")
        return 1


if __name__ == "__main__":
    sys.exit(main())
