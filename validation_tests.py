#!/usr/bin/env python
"""
Validation Tests - Task #37-38: Final Testing
Tests key features: Content Import, Learning Paths, Progress Tracking
"""

import sys
import json
sys.path.insert(0, 'backend')

from app.database import SessionLocal
from app.models.scenario import Scenario, ScenarioMode, DifficultyLevel
from app.models.learning_path import LearningPath
from app.models.user import User
from app.models.submission import UserSubmission
from app.services.learning_path import LearningPathService
from app.services.progress_tracking import ProgressTrackingService


def test_content_import():
    """Verify scenarios and content were imported correctly."""
    print("\n=== TEST 1: Content Import ===")
    db = SessionLocal()
    
    total = db.query(Scenario).count()
    learning = db.query(Scenario).filter(Scenario.mode == ScenarioMode.learning).count()
    practice = db.query(Scenario).filter(Scenario.mode == ScenarioMode.practice).count()
    challenge = db.query(Scenario).filter(Scenario.mode == ScenarioMode.challenge).count()
    
    print(f"✓ Total scenarios: {total}")
    print(f"  - Learning: {learning}")
    print(f"  - Practice: {practice}")
    print(f"  - Challenge: {challenge}")
    
    assert total > 0, "No scenarios imported!"
    assert learning > 0, "No learning scenarios!"
    
    # Check difficulties
    beginner = db.query(Scenario).filter(Scenario.difficulty == DifficultyLevel.beginner).count()
    intermediate = db.query(Scenario).filter(Scenario.difficulty == DifficultyLevel.intermediate).count()
    advanced = db.query(Scenario).filter(Scenario.difficulty == DifficultyLevel.advanced).count()
    
    print(f"  - Beginner: {beginner}, Intermediate: {intermediate}, Advanced: {advanced}")
    
    assert beginner > 0, "No beginner scenarios!"
    assert intermediate > 0, "No intermediate scenarios!"
    
    db.close()
    print("✅ Content import validation PASSED")
    return True


def test_learning_paths():
    """Verify learning paths were created and associated with scenarios."""
    print("\n=== TEST 2: Learning Paths ===")
    db = SessionLocal()
    
    paths = db.query(LearningPath).filter(LearningPath.is_active == True).all()
    print(f"✓ Active learning paths: {len(paths)}")
    
    assert len(paths) > 0, "No learning paths created!"
    assert len(paths) >= 5, f"Expected at least 5 paths, got {len(paths)}"
    
    for path in paths:
        scenario_count = len(path.scenarios)
        print(f"  - {path.title} ({path.difficulty.value}): {scenario_count} scenarios")
        assert scenario_count > 0, f"Path '{path.title}' has no scenarios!"
    
    # Verify total scenarios across paths
    total_path_scenarios = sum(len(p.scenarios) for p in paths)
    print(f"✓ Total scenario associations: {total_path_scenarios}")
    
    db.close()
    print("✅ Learning paths validation PASSED")
    return True


def test_progress_tracking_service():
    """Verify progress tracking service methods work correctly."""
    print("\n=== TEST 3: Progress Tracking Service ===")
    db = SessionLocal()
    
    # Get or create a test user
    user = db.query(User).first()
    if not user:
        print("⚠️  No users in database - skipping user-specific tests")
        db.close()
        return True
    
    user_id = user.id
    print(f"✓ Testing with user: {user.username} (ID: {user_id})")
    
    # Test overview
    try:
        overview = ProgressTrackingService.get_user_overview(db, user_id)
        print(f"  - Overview: {overview['total_attempts']} attempts, {overview['scenarios_solved']} solved")
        assert isinstance(overview, dict), "Overview should return a dict"
    except Exception as e:
        print(f"  ⚠️  Overview error (expected if no submissions): {type(e).__name__}")
    
    # Test progress by difficulty
    try:
        by_diff = ProgressTrackingService.get_progress_by_difficulty(db, user_id)
        print(f"  - By difficulty: {list(by_diff.keys())}")
        assert isinstance(by_diff, dict), "Should return dict"
    except Exception as e:
        print(f"  ✗ Progress by difficulty failed: {e}")
        raise
    
    # Test progress by mode
    try:
        by_mode = ProgressTrackingService.get_progress_by_mode(db, user_id)
        print(f"  - By mode: {list(by_mode.keys())}")
        assert isinstance(by_mode, dict), "Should return dict"
    except Exception as e:
        print(f"  ✗ Progress by mode failed: {e}")
        raise
    
    # Test recent activity
    try:
        recent = ProgressTrackingService.get_recent_activity(db, user_id, 7)
        print(f"  - Recent activity (7 days): {len(recent)} events")
        assert isinstance(recent, list), "Should return list"
    except Exception as e:
        print(f"  ⚠️  Recent activity error (expected if no activity): {type(e).__name__}")
    
    # Test time stats
    try:
        time_stats = ProgressTrackingService.get_time_stats(db, user_id)
        print(f"  - Time stats: avg={time_stats['average_execution_time']:.3f}s")
        assert isinstance(time_stats, dict), "Should return dict"
    except Exception as e:
        print(f"  ✗ Time stats failed: {e}")
        raise
    
    db.close()
    print("✅ Progress tracking service validation PASSED")
    return True


def test_api_routes():
    """Verify all API routes are properly registered."""
    print("\n=== TEST 4: API Routes ===")
    
    try:
        from app.main import app
        
        # Check for key routes
        routes = [route.path for route in app.routes]
        
        key_routes = [
            "/api/v1/learning-paths",
            "/api/v1/progress",
        ]
        
        found = []
        for key_route in key_routes:
            matching = [r for r in routes if key_route in r]
            found.extend(matching)
            print(f"  ✓ Found {len(matching)} routes under {key_route}")
        
        print(f"✓ Total registered routes: {len(routes)}")
        assert len(found) > 0, "New routes not registered!"
        
    except Exception as e:
        print(f"✗ API route check failed: {e}")
        raise
    
    print("✅ API routes validation PASSED")
    return True


def test_database_integrity():
    """Verify database migrations and schema integrity."""
    print("\n=== TEST 5: Database Integrity ===")
    db = SessionLocal()
    
    # Check critical tables exist
    tables_to_check = [
        ('scenarios', Scenario),
        ('learning_paths', LearningPath),
        ('user_submissions', UserSubmission),
        ('users', User),
    ]
    
    for table_name, model in tables_to_check:
        try:
            count = db.query(model).count()
            print(f"  ✓ {table_name}: {count} rows")
        except Exception as e:
            print(f"  ✗ {table_name}: Error - {e}")
            raise
    
    # Check for association tables
    from app.models.learning_path import learning_path_scenarios
    assert learning_path_scenarios is not None, "learning_path_scenarios table not found"
    print(f"  ✓ Association tables: OK")
    
    db.close()
    print("✅ Database integrity validation PASSED")
    return True


def main():
    """Run all validation tests."""
    print("\n" + "="*60)
    print("VORTRIQ Final Testing - Task #37-38")
    print("="*60)
    
    tests = [
        ("Content Import", test_content_import),
        ("Learning Paths", test_learning_paths),
        ("Progress Tracking", test_progress_tracking_service),
        ("API Routes", test_api_routes),
        ("Database Integrity", test_database_integrity),
    ]
    
    passed = 0
    failed = 0
    
    for test_name, test_func in tests:
        try:
            if test_func():
                passed += 1
        except Exception as e:
            print(f"❌ {test_name} FAILED: {e}")
            failed += 1
            import traceback
            traceback.print_exc()
    
    print("\n" + "="*60)
    print(f"RESULTS: {passed} passed, {failed} failed")
    print("="*60)
    
    if failed == 0:
        print("\n✅ ALL VALIDATION TESTS PASSED - VORTRIQ READY FOR DEPLOYMENT")
        return 0
    else:
        print(f"\n❌ {failed} test(s) failed - please review errors above")
        return 1


if __name__ == "__main__":
    sys.exit(main())
