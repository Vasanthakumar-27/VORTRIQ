"""
Seed 23 Python debugging scenarios across Learning / Practice / Challenge modes.
Run:  python -m app.seed_scenarios
"""

from datetime import datetime
from app.database import SessionLocal, engine
from app.models.scenario import Scenario, ScenarioMode, DifficultyLevel, Base

SCENARIOS = [
    # ── LEARNING mode (beginner, guided) ──────────────────────────────────────
    {
        "title": "Divide by Zero",
        "description": "This function should return the average of two numbers, but it crashes. Fix it.",
        "buggy_code": "def average(a, b):\n    return a / 0\n\nprint(average(10, 20))",
        "expected_output": "15.0",
        "hint": "Look at what you're dividing by. Should it really be 0?",
        "explanation": "The divisor was hardcoded as 0 instead of 2, causing ZeroDivisionError.",
        "bug_type": "ZeroDivisionError",
        "mode": ScenarioMode.learning,
        "difficulty": DifficultyLevel.beginner,
        "order_index": 1,
    },
    {
        "title": "Off-by-One in Range",
        "description": "Print numbers 1 through 5 inclusive. Currently the last number is missing.",
        "buggy_code": "for i in range(1, 5):\n    print(i)",
        "expected_output": "1\n2\n3\n4\n5",
        "hint": "Python's range(start, stop) stops BEFORE stop.",
        "explanation": "range(1, 5) yields 1,2,3,4. Change to range(1, 6) to include 5.",
        "bug_type": "OffByOne",
        "mode": ScenarioMode.learning,
        "difficulty": DifficultyLevel.beginner,
        "order_index": 2,
    },
    {
        "title": "String vs Integer",
        "description": "The function should double a number received as input, but it concatenates instead.",
        "buggy_code": 'def double(n):\n    return n + n\n\nprint(double("5"))',
        "expected_output": "10",
        "hint": "The argument is a string. Convert it to an integer first.",
        "explanation": 'Calling double("5") concatenates "5"+"5"="55". Cast with int(n) inside the function.',
        "bug_type": "TypeError",
        "mode": ScenarioMode.learning,
        "difficulty": DifficultyLevel.beginner,
        "order_index": 3,
    },
    {
        "title": "List Index Out of Range",
        "description": "Print the last element of the list. This crashes with an IndexError.",
        "buggy_code": "items = [10, 20, 30]\nprint(items[3])",
        "expected_output": "30",
        "hint": "Python lists are zero-indexed. A list with 3 items has indices 0, 1, 2.",
        "explanation": "items[3] is out of range. Use items[2] or items[-1] to get the last element.",
        "bug_type": "IndexError",
        "mode": ScenarioMode.learning,
        "difficulty": DifficultyLevel.beginner,
        "order_index": 4,
    },
    {
        "title": "Undefined Variable",
        "description": "Calculate the area of a rectangle. A NameError is raised before the result prints.",
        "buggy_code": "width = 5\narea = width * height\nprint(area)",
        "expected_output": "40",
        "hint": "height is used before it's defined. Add height = 8.",
        "explanation": "height was never assigned. Add `height = 8` before the area calculation.",
        "bug_type": "NameError",
        "mode": ScenarioMode.learning,
        "difficulty": DifficultyLevel.beginner,
        "order_index": 5,
    },
    {
        "title": "Wrong Comparison Operator",
        "description": "The function should assign 10 to x, but instead it compares. Fix it so x is 10.",
        "buggy_code": "def set_x():\n    x == 10\n    return x\n\nprint(set_x())",
        "expected_output": "10",
        "hint": "== is comparison. = is assignment.",
        "explanation": "x == 10 compares (result is discarded), so x is never assigned. Change to x = 10.",
        "bug_type": "LogicError",
        "mode": ScenarioMode.learning,
        "difficulty": DifficultyLevel.beginner,
        "order_index": 6,
    },
    {
        "title": "Indentation Bug",
        "description": "This function should return the sum of a list, but the return statement is outside the loop at the wrong level.",
        "buggy_code": "def sum_list(nums):\n    total = 0\n    for n in nums:\n        total += n\nreturn total\n\nprint(sum_list([1, 2, 3, 4]))",
        "expected_output": "10",
        "hint": "The return statement needs to be inside the function body.",
        "explanation": "`return total` at column 0 is outside the function. Indent it to align with `total = 0`.",
        "bug_type": "IndentationError",
        "mode": ScenarioMode.learning,
        "difficulty": DifficultyLevel.beginner,
        "order_index": 7,
    },

    # ── PRACTICE mode (intermediate, less guided) ─────────────────────────────
    {   # ── practice 1
        "title": "Mutable Default Argument",
        "description": "append_item should add a value to a fresh list each call. Fix the shared-state bug.",
        "buggy_code": "def append_item(val, lst=[]):\n    lst.append(val)\n    return lst\n\nprint(append_item(1))\nprint(append_item(2))",
        "expected_output": "[1]\n[2]",
        "hint": "Default mutable arguments are created once and shared across calls.",
        "explanation": "Use `lst=None` and `if lst is None: lst = []` inside the function.",
        "bug_type": "MutableDefault",
        "scenario_type": "bug_fix",
        "time_limit": 300,
        "mode": ScenarioMode.practice,
        "difficulty": DifficultyLevel.intermediate,
        "order_index": 1,
    },
    {   # ── practice 2
        "title": "Integer Division",
        "description": "Calculate 50% of 7. The result should be 3.5 but it returns 3.",
        "buggy_code": "def half(n):\n    return n / 2\n\nprint(half(7))",
        "expected_output": "3.5",
        "hint": "Python 3 / is true division. Check whether the issue is elsewhere.",
        "explanation": "Actually fine in Python 3 — this scenario tests confirming /. If you see 3, make sure you're not using // accidentally.",
        "bug_type": "DivisionType",
        "scenario_type": "debugging",
        "time_limit": 300,
        "mode": ScenarioMode.practice,
        "difficulty": DifficultyLevel.intermediate,
        "order_index": 2,
    },
    {   # ── practice 3
        "title": "Reversed Condition",
        "description": "classify() should return 'positive' for numbers > 0. Fix the reversed logic.",
        "buggy_code": "def classify(n):\n    if n < 0:\n        return 'positive'\n    else:\n        return 'negative'\n\nprint(classify(5))",
        "expected_output": "positive",
        "hint": "Trace the condition manually for n=5.",
        "explanation": "The condition is inverted: `n < 0` should be `n > 0`.",
        "bug_type": "LogicError",
        "scenario_type": "debugging",
        "time_limit": 300,
        "mode": ScenarioMode.practice,
        "difficulty": DifficultyLevel.intermediate,
        "order_index": 3,
    },
    {   # ── practice 4
        "title": "Missing Return in Recursive Function",
        "description": "Factorial function works for 0 but returns None for positive numbers. Fix it.",
        "buggy_code": "def factorial(n):\n    if n == 0:\n        return 1\n    n * factorial(n - 1)\n\nprint(factorial(5))",
        "expected_output": "120",
        "hint": "The recursive case forgets to return the result.",
        "explanation": "Add `return` before `n * factorial(n - 1)`.",
        "bug_type": "MissingReturn",
        "scenario_type": "debugging",
        "time_limit": 300,
        "mode": ScenarioMode.practice,
        "difficulty": DifficultyLevel.intermediate,
        "order_index": 4,
    },
    {   # ── practice 5
        "title": "Key Error in Dictionary",
        "description": "Retrieve the score for 'Alice'. Fix it without a try/except — use a safe lookup.",
        "buggy_code": "scores = {'Bob': 90, 'Alice': 85}\nprint(scores['alice'])",
        "expected_output": "85",
        "hint": "Dictionary keys are case-sensitive.",
        "explanation": "The key 'alice' doesn't exist; 'Alice' does. Fix the capitalisation.",
        "bug_type": "KeyError",
        "scenario_type": "bug_fix",
        "time_limit": 300,
        "mode": ScenarioMode.practice,
        "difficulty": DifficultyLevel.intermediate,
        "order_index": 5,
    },
    {   # ── practice 6
        "title": "Scope: Local vs Global",
        "description": "increment() should add 1 to the global count. Fix the scope error.",
        "buggy_code": "count = 0\n\ndef increment():\n    count += 1\n\nincrement()\nprint(count)",
        "expected_output": "1",
        "hint": "Python requires you to declare that you're modifying a global variable.",
        "explanation": "Add `global count` at the top of increment().",
        "bug_type": "UnboundLocalError",
        "scenario_type": "bug_fix",
        "time_limit": 300,
        "mode": ScenarioMode.practice,
        "difficulty": DifficultyLevel.intermediate,
        "order_index": 6,
    },
    {   # ── practice 7
        "title": "String Immutability",
        "description": "Replace the first character of 'hello' with 'H'. The code crashes; fix it properly.",
        "buggy_code": "s = 'hello'\ns[0] = 'H'\nprint(s)",
        "expected_output": "Hello",
        "hint": "Strings in Python are immutable — you can't assign to an index.",
        "explanation": "Build a new string: `s = 'H' + s[1:]`.",
        "bug_type": "TypeError",
        "scenario_type": "bug_fix",
        "time_limit": 300,
        "mode": ScenarioMode.practice,
        "difficulty": DifficultyLevel.intermediate,
        "order_index": 7,
    },
    {   # ── practice 8
        "title": "Fix Pagination Logic",
        "description": "paginate() should return items for page 2 with page_size 3. It returns the wrong slice. Fix it.",
        "buggy_code": "def paginate(items, page, page_size):\n    start = page * page_size\n    end = start + page_size\n    return items[start:end]\n\ndata = list(range(10))\nprint(paginate(data, 2, 3))",
        "expected_output": "[6, 7, 8]",
        "hint": "Page numbers are 1-based; adjust the start calculation.",
        "explanation": "Page 2 with size 3 means items 6–8. Use `start = (page - 1) * page_size`.",
        "bug_type": "OffByOne",
        "scenario_type": "debugging",
        "time_limit": 300,
        "mode": ScenarioMode.practice,
        "difficulty": DifficultyLevel.intermediate,
        "order_index": 8,
    },
    {   # ── practice 9
        "title": "Nested Loop Optimization",
        "description": "find_duplicates should return a list of items that appear more than once. Fix the slow O(n²) logic and the buggy output.",
        "buggy_code": "def find_duplicates(lst):\n    seen = []\n    dups = []\n    for item in lst:\n        if item in seen and item not in dups:\n            dups.append(item)\n        seen.append(item)\n    return sorted(dups)\n\nprint(find_duplicates([1, 3, 2, 1, 5, 3, 2]))",
        "expected_output": "[1, 2, 3]",
        "hint": "Use a set for O(1) lookups instead of a list.",
        "explanation": "Replace `seen = []` with `seen = set()` and use `seen.add(item)`. The logic itself is correct.",
        "bug_type": "Performance",
        "scenario_type": "optimization",
        "time_limit": 360,
        "mode": ScenarioMode.practice,
        "difficulty": DifficultyLevel.intermediate,
        "order_index": 9,
    },
    {   # ── practice 10
        "title": "Handle Invalid User Input",
        "description": "safe_divide should return None when dividing by zero instead of crashing. Fix the missing guard.",
        "buggy_code": "def safe_divide(a, b):\n    return a / b\n\nprint(safe_divide(10, 2))\nprint(safe_divide(5, 0))",
        "expected_output": "5.0\nNone",
        "hint": "Check whether b is zero before performing division.",
        "explanation": "Add `if b == 0: return None` at the top of the function.",
        "bug_type": "ZeroDivisionError",
        "scenario_type": "bug_fix",
        "time_limit": 240,
        "mode": ScenarioMode.practice,
        "difficulty": DifficultyLevel.intermediate,
        "order_index": 10,
    },

    # ── CHALLENGE mode (advanced, no hints) ────────────────────────────────────
    {
        "title": "Fibonacci Off-By-One",
        "description": "Return the first 7 Fibonacci numbers as a comma-separated string. Output is one short.",
        "buggy_code": "def fib(n):\n    a, b = 0, 1\n    result = []\n    for _ in range(n - 1):\n        result.append(a)\n        a, b = b, a + b\n    return result\n\nprint(', '.join(map(str, fib(7))))",
        "expected_output": "0, 1, 1, 2, 3, 5, 8",
        "hint": None,
        "explanation": "The loop runs n-1 times instead of n. Change range(n-1) to range(n).",
        "bug_type": "OffByOne",
        "mode": ScenarioMode.challenge,
        "difficulty": DifficultyLevel.advanced,
        "order_index": 1,
    },
    {
        "title": "Generator Exhaustion",
        "description": "Count how many even numbers are in the first 10 integers (0–9). The answer should be 5.",
        "buggy_code": "evens = (x for x in range(10) if x % 2 == 0)\nprint(sum(1 for _ in evens))\nprint(sum(1 for _ in evens))",
        "expected_output": "5\n0",
        "hint": None,
        "explanation": "A generator can only be iterated once. After the first sum(), evens is exhausted so the second yields 0. This is expected behaviour — the output should be 5 then 0.",
        "bug_type": "GeneratorExhaustion",
        "mode": ScenarioMode.challenge,
        "difficulty": DifficultyLevel.advanced,
        "order_index": 2,
    },
    {
        "title": "Late Binding Closure",
        "description": "Create a list of 3 functions where funcs[i]() returns i. Currently all return 2.",
        "buggy_code": "funcs = [lambda: i for i in range(3)]\nprint(funcs[0]())\nprint(funcs[1]())\nprint(funcs[2]())",
        "expected_output": "0\n1\n2",
        "hint": None,
        "explanation": "All lambdas capture i by reference. Fix with default arg: lambda i=i: i.",
        "bug_type": "LateClosure",
        "mode": ScenarioMode.challenge,
        "difficulty": DifficultyLevel.advanced,
        "order_index": 3,
    },
    {
        "title": "Integer Identity Trap",
        "description": "Check if two separately computed values equal 1000. The result should be True.",
        "buggy_code": "a = 1000\nb = 1000\nprint(a is b)",
        "expected_output": "True",
        "hint": None,
        "explanation": "Python only caches integers in [-5, 256]. `is` tests identity, not equality. Use `==` instead.",
        "bug_type": "IdentityVsEquality",
        "mode": ScenarioMode.challenge,
        "difficulty": DifficultyLevel.advanced,
        "order_index": 4,
    },
    {
        "title": "Modifying List During Iteration",
        "description": "Remove all odd numbers in-place from [1,2,3,4,5,6]. Result should print as [2, 4, 6].",
        "buggy_code": "nums = [1, 2, 3, 4, 5, 6]\nfor n in nums:\n    if n % 2 != 0:\n        nums.remove(n)\nprint(nums)",
        "expected_output": "[2, 4, 6]",
        "hint": None,
        "explanation": "Modifying a list while iterating skips elements. Iterate over a copy: `for n in nums[:]:`.",
        "bug_type": "MutationDuringIteration",
        "mode": ScenarioMode.challenge,
        "difficulty": DifficultyLevel.advanced,
        "order_index": 5,
    },
    {
        "title": "Float Precision Error",
        "description": "Sum 0.1 ten times and compare to 1.0 — should print True.",
        "buggy_code": "total = sum(0.1 for _ in range(10))\nprint(total == 1.0)",
        "expected_output": "True",
        "hint": None,
        "explanation": "Float arithmetic is imprecise. Use `round(total, 10) == 1.0` or `math.isclose(total, 1.0)`.",
        "bug_type": "FloatPrecision",
        "mode": ScenarioMode.challenge,
        "difficulty": DifficultyLevel.advanced,
        "order_index": 6,
        "time_limit": 420,
    },
    # ── New challenge scenarios (Month 5) ─────────────────────────────────────
    {
        "title": "Silent Exception Swallowing",
        "description": (
            "This function parses a config value and returns an integer. "
            "It should raise ValueError for invalid input, but instead returns -1 silently "
            "for every error, masking real bugs. Fix it so invalid input propagates properly. "
            "The function must return 42 for the string '42' and raise ValueError for 'abc'."
        ),
        "buggy_code": (
            "def parse_config(value):\n"
            "    try:\n"
            "        return int(value)\n"
            "    except Exception:\n"
            "        return -1\n"
            "\n"
            "try:\n"
            "    result = parse_config('abc')\n"
            "    print(result)\n"
            "except ValueError as e:\n"
            "    print('caught')\n"
        ),
        "expected_output": "caught",
        "hint": None,
        "explanation": (
            "Catching bare `Exception` swallows real errors. "
            "Replace with `except ValueError: raise` to let the caller handle invalid input."
        ),
        "bug_type": "ExceptionHandling",
        "mode": ScenarioMode.challenge,
        "difficulty": DifficultyLevel.advanced,
        "order_index": 7,
        "time_limit": 420,
    },
    {
        "title": "Infinite Recursion Missing Base Case",
        "description": (
            "This recursive countdown should print numbers from 5 down to 1 then print 'Done', "
            "but it crashes with RecursionError. Fix the missing base case."
        ),
        "buggy_code": (
            "import sys\n"
            "sys.setrecursionlimit(20)\n"
            "\n"
            "def countdown(n):\n"
            "    print(n)\n"
            "    countdown(n - 1)\n"
            "\n"
            "try:\n"
            "    countdown(5)\n"
            "    print('Done')\n"
            "except RecursionError:\n"
            "    print('RecursionError')\n"
        ),
        "expected_output": "5\n4\n3\n2\n1\nDone",
        "hint": None,
        "explanation": (
            "Add `if n <= 0: return` before the recursive call. "
            "Every recursive function needs a base case that stops the recursion."
        ),
        "bug_type": "InfiniteRecursion",
        "mode": ScenarioMode.challenge,
        "difficulty": DifficultyLevel.advanced,
        "order_index": 8,
        "time_limit": 420,
    },
    {
        "title": "Mutable Default Argument Cache Corruption",
        "description": (
            "This function uses a dict as a cache to memoize results. "
            "But calling it twice produces wrong results because the cache is shared "
            "across all calls. The output should be 'miss\\nhit' — fix it."
        ),
        "buggy_code": (
            "def fetch(key, cache={}):\n"
            "    if key in cache:\n"
            "        return 'hit'\n"
            "    cache[key] = True\n"
            "    return 'miss'\n"
            "\n"
            "# Simulate two separate request contexts\n"
            "def handle_request():\n"
            "    cache = {}\n"
            "    print(fetch('user_1', cache))\n"
            "    print(fetch('user_1', cache))\n"
            "\n"
            "handle_request()\n"
        ),
        "expected_output": "miss\nhit",
        "hint": None,
        "explanation": (
            "The mutable default `cache={}` is evaluated once and shared. "
            "Fix: use `cache=None` and set `if cache is None: cache = {}` inside the function, "
            "or pass the cache explicitly as shown in the caller."
        ),
        "bug_type": "MutableDefault",
        "mode": ScenarioMode.challenge,
        "difficulty": DifficultyLevel.advanced,
        "order_index": 9,
        "time_limit": 420,
    },
    {
        "title": "Off-By-One in Binary Search",
        "description": (
            "This binary search should return the index of the target in a sorted list, "
            "or -1 if not found. It returns -1 for every query due to a fencepost error. "
            "Fix it so searching [1,3,5,7,9] for 7 returns 3."
        ),
        "buggy_code": (
            "def binary_search(arr, target):\n"
            "    lo, hi = 0, len(arr) - 1\n"
            "    while lo < hi:\n"
            "        mid = (lo + hi) // 2\n"
            "        if arr[mid] == target:\n"
            "            return mid\n"
            "        elif arr[mid] < target:\n"
            "            lo = mid + 1\n"
            "        else:\n"
            "            hi = mid - 1\n"
            "    return -1\n"
            "\n"
            "print(binary_search([1, 3, 5, 7, 9], 7))\n"
        ),
        "expected_output": "3",
        "hint": None,
        "explanation": (
            "Change `while lo < hi` to `while lo <= hi`. "
            "When only one element remains (`lo == hi`), it might still be the target — "
            "using strict `<` skips that final check."
        ),
        "bug_type": "OffByOne",
        "mode": ScenarioMode.challenge,
        "difficulty": DifficultyLevel.advanced,
        "order_index": 10,
        "time_limit": 420,
    },
    {
        "title": "Broken Token Expiry Check",
        "description": (
            "This authentication helper validates a JWT-like token dict. "
            "It should return True only when the token is not expired AND has role 'admin'. "
            "Due to operator precedence, it grants access incorrectly. "
            "Fix it so {'role': 'user', 'expired': False} returns False."
        ),
        "buggy_code": (
            "def is_authorized(token):\n"
            "    return token['role'] == 'admin' or not token['expired'] and token['role'] == 'admin'\n"
            "\n"
            "t1 = {'role': 'admin', 'expired': False}\n"
            "t2 = {'role': 'user',  'expired': False}\n"
            "print(is_authorized(t1))\n"
            "print(is_authorized(t2))\n"
        ),
        "expected_output": "True\nFalse",
        "hint": None,
        "explanation": (
            "Python's `and` binds tighter than `or`, so the condition short-circuits incorrectly. "
            "The correct logic is simply: `return not token['expired'] and token['role'] == 'admin'`."
        ),
        "bug_type": "LogicError",
        "mode": ScenarioMode.challenge,
        "difficulty": DifficultyLevel.advanced,
        "order_index": 11,
        "time_limit": 480,
    },
    {
        "title": "Quadratic String Concatenation",
        "description": (
            "This function builds a CSV line by appending strings in a loop — an O(n²) pattern "
            "that degrades badly at scale. Replace the loop with a single `join` call. "
            "Output must be: 'a,b,c,d,e'"
        ),
        "buggy_code": (
            "def build_csv(items):\n"
            "    result = ''\n"
            "    for i, item in enumerate(items):\n"
            "        if i > 0:\n"
            "            result += ','\n"
            "        result += item\n"
            "    return result\n"
            "\n"
            "print(build_csv(['a', 'b', 'c', 'd', 'e']))\n"
        ),
        "expected_output": "a,b,c,d,e",
        "hint": None,
        "explanation": (
            "String concatenation in a loop creates O(n²) copies. "
            "The idiomatic fix: `return ','.join(items)` — a single pass, O(n)."
        ),
        "bug_type": "Performance",
        "mode": ScenarioMode.challenge,
        "difficulty": DifficultyLevel.advanced,
        "order_index": 12,
        "time_limit": 360,
    },
    {
        "title": "Incorrect Dictionary Deep Copy",
        "description": (
            "This function is supposed to create an independent copy of a nested config dict "
            "and set a new value without affecting the original. Due to a shallow copy, "
            "the original is mutated. Fix it so the original config['db']['host'] stays 'localhost'."
        ),
        "buggy_code": (
            "import copy\n"
            "\n"
            "def override_config(config, key_path, value):\n"
            "    new_config = config.copy()  # BUG: shallow copy\n"
            "    keys = key_path.split('.')\n"
            "    node = new_config\n"
            "    for k in keys[:-1]:\n"
            "        node = node[k]\n"
            "    node[keys[-1]] = value\n"
            "    return new_config\n"
            "\n"
            "original = {'db': {'host': 'localhost', 'port': 5432}}\n"
            "patched = override_config(original, 'db.host', 'prod-db')\n"
            "print(original['db']['host'])\n"
        ),
        "expected_output": "localhost",
        "hint": None,
        "explanation": (
            "`.copy()` only duplicates the top-level dict; nested dicts are still shared. "
            "Use `copy.deepcopy(config)` to get a fully independent copy."
        ),
        "bug_type": "DeepCopy",
        "mode": ScenarioMode.challenge,
        "difficulty": DifficultyLevel.advanced,
        "order_index": 13,
        "time_limit": 420,
    },
    {
        "title": "Class Variable vs Instance Variable",
        "description": (
            "This BankAccount class uses a class-level variable for balance. "
            "Depositing into one account changes all accounts. Fix it so each account "
            "tracks its own balance independently. After depositing 100 into acc1 and "
            "200 into acc2, printing both should give '100' then '200'."
        ),
        "buggy_code": (
            "class BankAccount:\n"
            "    balance = 0  # BUG: class variable shared by all instances\n"
            "\n"
            "    def deposit(self, amount):\n"
            "        self.balance += amount\n"
            "\n"
            "acc1 = BankAccount()\n"
            "acc2 = BankAccount()\n"
            "acc1.deposit(100)\n"
            "acc2.deposit(200)\n"
            "print(acc1.balance)\n"
            "print(acc2.balance)\n"
        ),
        "expected_output": "100\n200",
        "hint": None,
        "explanation": (
            "Class variables are shared across all instances. "
            "Move the initialisation into `__init__`: `self.balance = 0`. "
            "Then each instance gets its own independent `balance` attribute."
        ),
        "bug_type": "ClassVariable",
        "mode": ScenarioMode.challenge,
        "difficulty": DifficultyLevel.advanced,
        "order_index": 14,
        "time_limit": 420,
    },
]


def seed():
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        added = 0
        for data in SCENARIOS:
            existing = db.query(Scenario).filter(Scenario.title == data["title"]).first()
            if not existing:
                db.add(Scenario(**data))
                added += 1
        db.commit()
        if added:
            print(f"Seeded {added} new scenario(s).")
        else:
            print("Seed skipped — all scenarios already present.")
    finally:
        db.close()


if __name__ == "__main__":
    seed()
