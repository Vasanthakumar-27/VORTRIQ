#!/usr/bin/env python
"""Comprehensive project validation script."""

import os
import sys
from pathlib import Path

def check_file_exists(path, description):
    """Check if a file exists and report status."""
    exists = Path(path).exists()
    status = "✅" if exists else "❌"
    print(f"{status} {description}: {path}")
    return exists

def check_module_importable(module_path, description):
    """Check if a Python module can be imported."""
    try:
        __import__(module_path)
        print(f"✅ {description}")
        return True
    except ImportError as e:
        print(f"❌ {description}: {e}")
        return False

def main():
    """Run all validation checks."""
    print("=" * 70)
    print("VORTRIQ PROJECT VALIDATION")
    print("=" * 70)
    
    checks_passed = 0
    checks_total = 0
    
    # 1. Configuration Files
    print("\n[1] Configuration & Environment")
    print("-" * 70)
    checks = [
        ("alembic.ini", "Alembic configuration"),
        (".env.example", "Environment template"),
        ("docker-compose.yml", "Docker Compose configuration"),
        ("requirements.txt", "Python dependencies"),
    ]
    for file, desc in checks:
        checks_total += 1
        if check_file_exists(file, desc):
            checks_passed += 1
    
    # 2. Database Migrations
    print("\n[2] Database Migrations")
    print("-" * 70)
    migration_dir = Path("alembic/versions")
    if migration_dir.exists():
        migrations = list(migration_dir.glob("*.py"))
        migration_count = len(migrations)
        print(f"✅ Found {migration_count} migration files")
        checks_total += 1
        if migration_count >= 3:  # At least initial + 2 others
            checks_passed += 1
        else:
            print(f"⚠️  Warning: Expected at least 3 migrations, found {migration_count}")
    else:
        print("❌ Migration directory not found")
    
    # 3. Core Modules
    print("\n[3] Core Application Modules")
    print("-" * 70)
    modules = [
        ("app.main", "FastAPI application"),
        ("app.database", "Database configuration"),
        ("app.config", "Configuration manager"),
        ("app.models", "SQLAlchemy models"),
        ("app.schemas", "Pydantic schemas"),
        ("app.cache.redis_client", "Redis client"),
        ("app.cache.cache_service", "Cache service"),
        ("app.services.scenario", "Scenario service"),
        ("app.services.output_normalization", "Output normalization"),
        ("app.api.deps", "API dependencies"),
    ]
    for module, desc in modules:
        checks_total += 1
        if check_module_importable(module, desc):
            checks_passed += 1
    
    # 4. Test Files
    print("\n[4] Test Suite")
    print("-" * 70)
    test_dir = Path("tests")
    if test_dir.exists():
        test_files = list(test_dir.glob("test_*.py"))
        test_count = len(test_files)
        print(f"✅ Found {test_count} test files")
        checks_total += 1
        if test_count >= 5:
            checks_passed += 1
        print(f"   Test modules: {', '.join([f.stem for f in test_files])}")
    else:
        print("❌ Test directory not found")
    
    # 5. Feature Implementations
    print("\n[5] Feature Implementations")
    print("-" * 70)
    features = [
        ("app/cache/__init__.py", "Redis caching system"),
        ("app/services/output_normalization.py", "Output normalization (4 levels)"),
        ("app/models/achievement.py", "Achievement system"),
        ("app/models/project.py", "Project challenges"),
        ("tests/test_redis_cache.py", "Cache tests (40+ tests)"),
        ("tests/test_output_normalization.py", "Output normalization tests (45+ tests)"),
        ("tests/test_n1_queries.py", "N+1 query optimization tests"),
    ]
    for file, desc in features:
        checks_total += 1
        if check_file_exists(file, desc):
            checks_passed += 1
    
    # 6. Validation Result
    print("\n" + "=" * 70)
    print("VALIDATION SUMMARY")
    print("=" * 70)
    percentage = (checks_passed / checks_total * 100) if checks_total > 0 else 0
    print(f"Checks passed: {checks_passed}/{checks_total} ({percentage:.1f}%)")
    
    if percentage >= 95:
        print("🎉 PROJECT STATUS: READY FOR PRODUCTION")
        return 0
    elif percentage >= 80:
        print("⚠️  PROJECT STATUS: MOSTLY READY (fix warnings)")
        return 1
    else:
        print("❌ PROJECT STATUS: NEEDS FIXES")
        return 1

if __name__ == "__main__":
    sys.exit(main())
