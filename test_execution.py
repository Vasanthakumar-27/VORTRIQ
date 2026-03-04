#!/usr/bin/env python3
"""
Test script for Month 2 Code Execution Engine
"""

import requests
import json
import time

BASE_URL = "http://localhost:8000"
API_V1_PREFIX = "/api/v1"

def test_register():
    """Test user registration"""
    print("\n=== Testing User Registration ===")
    
    user_data = {
        "email": "executor_test@vortriq.dev",
        "username": "executor_tester",
        "password": "TestPassword123!"
    }
    
    response = requests.post(
        f"{BASE_URL}{API_V1_PREFIX}/auth/register",
        json=user_data
    )
    
    print(f"Status Code: {response.status_code}")
    print(f"Response: {response.json()}")
    
    return response.status_code in [200, 201]

def test_login():
    """Test user login"""
    print("\n=== Testing User Login ===")
    
    login_data = {
        "username": "executor_test@vortriq.dev",
        "password": "TestPassword123!"
    }
    
    response = requests.post(
        f"{BASE_URL}{API_V1_PREFIX}/auth/login",
        data=login_data  # Note: OAuth2PasswordRequestForm uses form data, not JSON
    )
    
    print(f"Status Code: {response.status_code}")
    if response.status_code == 200:
        token = response.json()["access_token"]
        print(f"Token: {token[:50]}...")
        return token
    else:
        print(f"Error: {response.json()}")
        return None

def test_code_execution(token):
    """Test code execution endpoint"""
    print("\n=== Testing Code Execution ===")
    
    headers = {
        "Authorization": f"Bearer {token}"
    }
    
    # Test 1: Simple print
    print("\n--- Test 1: Simple Print ---")
    code = 'print("Hello, VORTRIQ!")'
    
    response = requests.post(
        f"{BASE_URL}{API_V1_PREFIX}/code/execute",
        json={"code": code, "language": "python"},
        headers=headers
    )
    
    print(f"Status Code: {response.status_code}")
    result = response.json()
    print(f"Output: {result.get('output')}")
    print(f"Error: {result.get('error')}")
    print(f"Status: {result.get('status')}")
    print(f"Exec Time: {result.get('execution_time')}s")
    
    # Test 2: Math
    print("\n--- Test 2: Math Operations ---")
    code = '''
result = 42 + 8
print(f"42 + 8 = {result}")

numbers = [1, 2, 3, 4, 5]
print(f"Sum of {numbers} = {sum(numbers)}")
'''
    
    response = requests.post(
        f"{BASE_URL}{API_V1_PREFIX}/code/execute",
        json={"code": code, "language": "python"},
        headers=headers
    )
    
    print(f"Status Code: {response.status_code}")
    result = response.json()
    print(f"Output: {result.get('output')}")
    print(f"Status: {result.get('status')}")
    
    # Test 3: Error handling
    print("\n--- Test 3: Syntax Error ---")
    code = 'print("incomplete string'
    
    response = requests.post(
        f"{BASE_URL}{API_V1_PREFIX}/code/execute",
        json={"code": code, "language": "python"},
        headers=headers
    )
    
    print(f"Status Code: {response.status_code}")
    result = response.json()
    print(f"Error: {result.get('error')}")
    print(f"Status: {result.get('status')}")
    
    # Test 4: Runtime error
    print("\n--- Test 4: Runtime Error ---")
    code = '''
x = 10
y = 0
result = x / y
print(result)
'''
    
    response = requests.post(
        f"{BASE_URL}{API_V1_PREFIX}/code/execute",
        json={"code": code, "language": "python"},
        headers=headers
    )
    
    print(f"Status Code: {response.status_code}")
    result = response.json()
    print(f"Error: {result.get('error')}")
    print(f"Status: {result.get('status')}")
    
    # Test 5: Timeout (5+ seconds)
    print("\n--- Test 5: Timeout (Infinite Loop) ---")
    code = '''
import time
while True:
    time.sleep(0.1)
print("This should timeout")
'''
    
    start = time.time()
    response = requests.post(
        f"{BASE_URL}{API_V1_PREFIX}/code/execute",
        json={"code": code, "language": "python"},
        headers=headers,
        timeout=15  # Give it 15 seconds total
    )
    elapsed = time.time() - start
    
    print(f"Status Code: {response.status_code}")
    result = response.json()
    print(f"Status: {result.get('status')}")
    print(f"Error: {result.get('error')}")
    print(f"Total time: {elapsed:.2f}s (expected ~5s timeout)")

if __name__ == "__main__":
    print("VORTRIQ Month 2 - Code Execution Engine Test Suite")
    print("=" * 50)
    
    # Step 1: Try to register
    if test_register():
        print("✓ Registration successful or user already exists")
    else:
        print("✗ Registration failed")
    
    # Step 2: Login
    token = test_login()
    if token:
        print("✓ Login successful")
        
        # Step 3: Run execution tests
        test_code_execution(token)
        print("\n" + "=" * 50)
        print("Test suite completed!")
    else:
        print("✗ Login failed - cannot continue with execution tests")
