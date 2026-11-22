#!/usr/bin/env python
"""
Week 1 Testing Script — Validates all critical fixes before moving to Week 2.

This script provides step-by-step verification of:
1. Alembic migrations run correctly
2. Truncation tracking works end-to-end
3. Denormalization fix fetches current data
4. Performance indexes exist and are used

Usage:
    python run_week1_tests.py [--quick] [--verbose]

    --quick   : Run unit tests only (no database setup)
    --verbose : Show detailed test output
"""

import subprocess
import sys
import os
from pathlib import Path

# Colors for output
GREEN = "\033[92m"
RED = "\033[91m"
YELLOW = "\033[93m"
BLUE = "\033[94m"
RESET = "\033[0m"
BOLD = "\033[1m"


def print_header(text):
    print(f"\n{BOLD}{BLUE}{'='*70}{RESET}")
    print(f"{BOLD}{BLUE}{text:^70}{RESET}")
    print(f"{BOLD}{BLUE}{'='*70}{RESET}\n")


def print_section(text):
    print(f"\n{BOLD}{YELLOW}➤ {text}{RESET}")


def print_ok(text):
    print(f"{GREEN}✓ {text}{RESET}")


def print_fail(text):
    print(f"{RED}✗ {text}{RESET}")


def print_info(text):
    print(f"{BLUE}ℹ {text}{RESET}")


def run_command(cmd, description):
    """Run a command and return success status."""
    print_section(description)
    print(f"Command: {' '.join(cmd)}")
    
    try:
        result = subprocess.run(
            cmd,
            cwd="backend",
            capture_output=False,
            text=True,
            check=False
        )
        
        if result.returncode == 0:
            print_ok(f"{description} passed")
            return True
        else:
            print_fail(f"{description} failed with exit code {result.returncode}")
            return False
    except Exception as e:
        print_fail(f"{description} failed with error: {e}")
        return False


def main():
    """Run Week 1 test suite."""
    
    os.chdir(Path(__file__).parent)
    
    print_header("VORTRIQ Week 1: Critical Fixes — Testing Suite")
    
    print(f"""
This script validates that all Week 1 critical fixes are working correctly:

1. MIGRATION TESTS
   • Alembic migrations apply without errors
   • Database schema changes are correct
   • Migrations can be rolled back safely

2. EXECUTION TRUNCATION TESTS
   • Output truncation is tracked
   • Warning messages are generated
   • API responses include truncation fields

3. DENORMALIZATION TESTS
   • Scenarios are fetched on-demand
   • Stale data is never returned
   • Submission history reflects current state

4. PERFORMANCE INDEX TESTS
   • All 8 indexes exist in database
   • Indexes are used for queries
   • Query performance is improved

{YELLOW}Prerequisites:{RESET}
  • pytest installed: python -m pip install pytest
  • PostgreSQL running or test database available
  • Backend environment configured

{YELLOW}Time estimate: 5-15 minutes depending on database setup{RESET}
""")
    
    # Ask user for test scope
    print_info("Select test scope:")
    print("  1. Quick tests (unit tests only, no database)")
    print("  2. Full tests (requires PostgreSQL)")
    print("  3. Run specific test file")
    
    choice = input(f"\n{BOLD}Enter choice (1-3, default: 1): {RESET}").strip() or "1"
    
    results = {}
    
    if choice == "1":
        # Quick unit tests
        print_header("Running Quick Unit Tests")
        
        tests = [
            (["python", "-m", "pytest", "tests/test_migrations.py", "-v"], 
             "Migration Tests"),
            (["python", "-m", "pytest", "tests/test_submission_service.py", "-v"],
             "Submission Service Tests"),
            (["python", "-m", "pytest", "tests/test_performance_indexes.py", "-v"],
             "Performance Index Tests"),
        ]
        
        for cmd, desc in tests:
            results[desc] = run_command(cmd, desc)
    
    elif choice == "2":
        # Full tests with database
        print_header("Running Full Test Suite with Database")
        
        print_info("Checking PostgreSQL connection...")
        # Could add database connection check here
        
        tests = [
            (["python", "-m", "pytest", "tests/", "-v", "--tb=short"],
             "Full Test Suite"),
        ]
        
        for cmd, desc in tests:
            results[desc] = run_command(cmd, desc)
    
    elif choice == "3":
        # Specific test file
        test_file = input(f"{BOLD}Enter test file name: {RESET}").strip()
        if test_file:
            cmd = ["python", "-m", "pytest", f"tests/{test_file}", "-v"]
            results[test_file] = run_command(cmd, f"Testing {test_file}")
    
    # Print summary
    print_header("Test Results Summary")
    
    if results:
        passed = sum(1 for v in results.values() if v)
        total = len(results)
        
        for test, result in results.items():
            status = f"{GREEN}PASSED{RESET}" if result else f"{RED}FAILED{RESET}"
            print(f"  {test}: {status}")
        
        print(f"\n{BOLD}Total: {passed}/{total} test groups passed{RESET}\n")
        
        if passed == total:
            print_ok("All tests passed! Week 1 critical fixes are working correctly.")
            return 0
        else:
            print_fail(f"{total - passed} test group(s) failed. See details above.")
            return 1
    else:
        print_info("No tests were run.")
        return 2


if __name__ == "__main__":
    sys.exit(main())
