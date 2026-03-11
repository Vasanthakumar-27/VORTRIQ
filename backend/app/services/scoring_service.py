"""
Scoring Service — computes a capability score for each scenario attempt.

Score formula (0–100):
  base = 100
  time_penalty   = min(30, (time_taken / time_limit) * 30)   if timed
  hint_penalty   = hints_used * 10
  attempt_penalty = max(0, (attempts_count - 1) * 5)
  score = max(0, base - time_penalty - hint_penalty - attempt_penalty)

For untimed scenarios the time component is skipped (full 30 pts kept).
"""

from __future__ import annotations


def calculate_score(
    *,
    passed: bool,
    time_taken: float | None,
    time_limit: int | None,
    hints_used: int,
    attempts_count: int,
) -> float:
    """Return a 0–100 score for a scenario attempt.

    Only calculates a meaningful score when the attempt *passed*.
    Failed attempts receive 0.
    """
    if not passed:
        return 0.0

    base = 100.0

    # ── Time penalty (up to 30 points) ───────────────────────────────────────
    time_penalty = 0.0
    if time_limit and time_limit > 0 and time_taken is not None:
        ratio = min(1.0, time_taken / time_limit)
        time_penalty = ratio * 30.0

    # ── Hint penalty (10 per hint used) ──────────────────────────────────────
    hint_penalty = hints_used * 10.0

    # ── Attempt penalty (5 per extra attempt after the first) ────────────────
    attempt_penalty = max(0, (attempts_count - 1)) * 5.0

    score = base - time_penalty - hint_penalty - attempt_penalty
    return round(max(0.0, score), 1)


def score_breakdown(
    *,
    passed: bool,
    time_taken: float | None,
    time_limit: int | None,
    hints_used: int,
    attempts_count: int,
) -> dict:
    """Return score together with the individual penalty components."""
    if not passed:
        return {
            "score": 0.0,
            "base": 100.0,
            "time_penalty": None,
            "hint_penalty": hints_used * 10.0,
            "attempt_penalty": max(0, (attempts_count - 1)) * 5.0,
        }

    base = 100.0
    time_penalty: float | None = None
    if time_limit and time_limit > 0 and time_taken is not None:
        ratio = min(1.0, time_taken / time_limit)
        time_penalty = round(ratio * 30.0, 1)

    hint_penalty = hints_used * 10.0
    attempt_penalty = max(0, (attempts_count - 1)) * 5.0
    score = round(max(0.0, base - (time_penalty or 0.0) - hint_penalty - attempt_penalty), 1)

    return {
        "score": score,
        "base": base,
        "time_penalty": time_penalty,
        "hint_penalty": hint_penalty,
        "attempt_penalty": attempt_penalty,
    }
