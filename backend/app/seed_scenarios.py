"""
Seed 20 Python debugging scenarios across Learning / Practice / Challenge modes.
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
    {
        "title": "Mutable Default Argument",
        "description": "append_item should add a value to a fresh list each call. Fix the shared-state bug.",
        "buggy_code": "def append_item(val, lst=[]):\n    lst.append(val)\n    return lst\n\nprint(append_item(1))\nprint(append_item(2))",
        "expected_output": "[1]\n[2]",
        "hint": "Default mutable arguments are created once and shared across calls.",
        "explanation": "Use `lst=None` and `if lst is None: lst = []` inside the function.",
        "bug_type": "MutableDefault",
        "mode": ScenarioMode.practice,
        "difficulty": DifficultyLevel.intermediate,
        "order_index": 1,
    },
    {
        "title": "Integer Division",
        "description": "Calculate 50% of 7. The result should be 3.5 but it returns 3.",
        "buggy_code": "def half(n):\n    return n / 2\n\nprint(half(7))",
        "expected_output": "3.5",
        "hint": "Python 3 / is true division. Check whether the issue is elsewhere.",
        "explanation": "Actually fine in Python 3 — this scenario tests confirming /. If you see 3, make sure you're not using // accidentally.",
        "bug_type": "DivisionType",
        "mode": ScenarioMode.practice,
        "difficulty": DifficultyLevel.intermediate,
        "order_index": 2,
    },
    {
        "title": "Reversed Condition",
        "description": "classify() should return 'positive' for numbers > 0. Fix the reversed logic.",
        "buggy_code": "def classify(n):\n    if n < 0:\n        return 'positive'\n    else:\n        return 'negative'\n\nprint(classify(5))",
        "expected_output": "positive",
        "hint": "Trace the condition manually for n=5.",
        "explanation": "The condition is inverted: `n < 0` should be `n > 0`.",
        "bug_type": "LogicError",
        "mode": ScenarioMode.practice,
        "difficulty": DifficultyLevel.intermediate,
        "order_index": 3,
    },
    {
        "title": "Missing Return in Recursive Function",
        "description": "Factorial function works for 0 but returns None for positive numbers. Fix it.",
        "buggy_code": "def factorial(n):\n    if n == 0:\n        return 1\n    n * factorial(n - 1)\n\nprint(factorial(5))",
        "expected_output": "120",
        "hint": "The recursive case forgets to return the result.",
        "explanation": "Add `return` before `n * factorial(n - 1)`.",
        "bug_type": "MissingReturn",
        "mode": ScenarioMode.practice,
        "difficulty": DifficultyLevel.intermediate,
        "order_index": 4,
    },
    {
        "title": "Key Error in Dictionary",
        "description": "Retrieve the score for 'Alice'. Fix it without a try/except — use a safe lookup.",
        "buggy_code": "scores = {'Bob': 90, 'Alice': 85}\nprint(scores['alice'])",
        "expected_output": "85",
        "hint": "Dictionary keys are case-sensitive.",
        "explanation": "The key 'alice' doesn't exist; 'Alice' does. Fix the capitalisation.",
        "bug_type": "KeyError",
        "mode": ScenarioMode.practice,
        "difficulty": DifficultyLevel.intermediate,
        "order_index": 5,
    },
    {
        "title": "Scope: Local vs Global",
        "description": "increment() should add 1 to the global count. Fix the scope error.",
        "buggy_code": "count = 0\n\ndef increment():\n    count += 1\n\nincrement()\nprint(count)",
        "expected_output": "1",
        "hint": "Python requires you to declare that you're modifying a global variable.",
        "explanation": "Add `global count` at the top of increment().",
        "bug_type": "UnboundLocalError",
        "mode": ScenarioMode.practice,
        "difficulty": DifficultyLevel.intermediate,
        "order_index": 6,
    },
    {
        "title": "String Immutability",
        "description": "Replace the first character of 'hello' with 'H'. The code crashes; fix it properly.",
        "buggy_code": "s = 'hello'\ns[0] = 'H'\nprint(s)",
        "expected_output": "Hello",
        "hint": "Strings in Python are immutable — you can't assign to an index.",
        "explanation": "Build a new string: `s = 'H' + s[1:]`.",
        "bug_type": "TypeError",
        "mode": ScenarioMode.practice,
        "difficulty": DifficultyLevel.intermediate,
        "order_index": 7,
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
    },
]


def seed():
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        existing = db.query(Scenario).count()
        if existing > 0:
            print(f"Seed skipped — {existing} scenarios already in DB.")
            return
        for data in SCENARIOS:
            scenario = Scenario(**data)
            db.add(scenario)
        db.commit()
        print(f"Seeded {len(SCENARIOS)} scenarios.")
    finally:
        db.close()


if __name__ == "__main__":
    seed()
