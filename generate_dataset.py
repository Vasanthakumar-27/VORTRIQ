import json
import os

os.makedirs("content", exist_ok=True)

learning = []
practice = []
challenge = []

# -------- Learning Mode (50) --------
for i in range(1, 51):
    learning.append({
        "title": f"Learning Debug Problem {i}",
        "mode": "learning",
        "difficulty": "easy",
        "category": "debugging",
        "description": "Fix the bug in the given Python code.",
        "starter_code": "def add(a,b):\n return a-b",
        "expected_output": "Correct addition result",
        "hints": [
            "Check arithmetic operator",
            "Verify the function logic"
        ]
    })

# -------- Practice Mode (35) --------
for i in range(1, 36):
    practice.append({
        "title": f"Practice Scenario {i}",
        "mode": "practice",
        "difficulty": "medium",
        "category": "problem-solving",
        "description": "Solve the real-world coding problem.",
        "starter_code": "def process(data):\n pass",
        "expected_output": "Correct processed result",
        "hints": [
            "Consider edge cases",
            "Check input validation"
        ]
    })

# -------- Challenge Mode (100) --------
for i in range(1, 101):
    challenge.append({
        "title": f"Engineering Challenge {i}",
        "mode": "challenge",
        "difficulty": "hard",
        "category": "algorithm",
        "description": "Optimize or debug this complex logic.",
        "starter_code": "def compute(n):\n return n",
        "expected_output": "Optimized solution",
        "hints": [
            "Consider algorithm complexity",
            "Think about data structures"
        ]
    })

with open("content/learning_questions.json", "w") as f:
    json.dump(learning, f, indent=2)

with open("content/practice_questions.json", "w") as f:
    json.dump(practice, f, indent=2)

with open("content/challenge_questions.json", "w") as f:
    json.dump(challenge, f, indent=2)

print("✅ Dataset generated successfully.")