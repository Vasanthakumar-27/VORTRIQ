"""
Output Normalization Module — Robust code execution output handling.

This module provides normalization for code execution output to enable
reliable comparison across different systems, languages, and environments.

Key scenarios handled:
- Different line endings (\n vs \r\n vs \r)
- Leading/trailing whitespace variations
- Multiple consecutive spaces (formatting differences)
- Empty lines and blank line differences
- Mixed indentation (tabs vs spaces)
- System-specific output differences (Windows vs Linux vs macOS)

Usage:
    from app.services.output_normalization import normalize_output, compare_outputs
    
    actual = "Hello\\r\\nWorld\\n\\n"  # Windows line endings
    expected = "Hello\\nWorld"
    
    # Normalize both for comparison
    if compare_outputs(actual, expected, strict=False):
        print("Outputs match!")
"""

import re
import logging
from typing import Tuple, Optional
from enum import Enum

logger = logging.getLogger(__name__)


class NormalizationLevel(str, Enum):
    """
    Normalization levels controlling strictness of comparison.
    
    STRICT: No normalization (exact match required)
    DEFAULT: Normalize line endings and trailing whitespace
    LENIENT: Also normalize internal whitespace
    VERY_LENIENT: Also ignore empty lines
    """
    STRICT = "strict"
    DEFAULT = "default"
    LENIENT = "lenient"
    VERY_LENIENT = "very_lenient"


def normalize_line_endings(text: str) -> str:
    """
    Normalize all line endings to Unix-style (\\n).
    
    Handles:
    - Windows (\\r\\n)
    - Classic Mac (\\r)
    - Unix (\\n)
    - Mixed line endings within same text
    
    Args:
        text: Text with potentially mixed line endings
        
    Returns:
        Text with all line endings converted to \\n
    """
    # Replace Windows line endings
    text = text.replace('\r\n', '\n')
    # Replace remaining Mac line endings
    text = text.replace('\r', '\n')
    return text


def normalize_trailing_whitespace(text: str) -> str:
    """
    Remove trailing whitespace from each line.
    
    Args:
        text: Text with potential trailing whitespace
        
    Returns:
        Text with trailing whitespace removed from each line
    """
    lines = text.split('\n')
    # Remove trailing whitespace from each line
    lines = [line.rstrip() for line in lines]
    return '\n'.join(lines)


def normalize_internal_whitespace(text: str) -> str:
    """
    Normalize multiple consecutive spaces to single space.
    
    Handles:
    - Multiple spaces between words
    - Tabs converted to spaces
    - Multiple tabs
    
    Args:
        text: Text with potential whitespace variation
        
    Returns:
        Text with internal whitespace normalized
    """
    # Replace tabs with spaces
    text = text.replace('\t', '    ')
    # Replace multiple spaces with single space (but preserve line structure)
    lines = text.split('\n')
    lines = [re.sub(r' +', ' ', line) for line in lines]
    return '\n'.join(lines)


def normalize_empty_lines(text: str) -> str:
    """
    Remove consecutive empty lines, keeping at most one blank line.
    
    Handles:
    - Multiple consecutive blank lines
    - Lines with only whitespace
    
    Args:
        text: Text with potential empty line variations
        
    Returns:
        Text with empty line sequences collapsed
    """
    lines = text.split('\n')
    
    # Remove lines that are only whitespace
    cleaned_lines = []
    for line in lines:
        if line.strip():  # Non-empty line
            cleaned_lines.append(line)
        elif cleaned_lines and cleaned_lines[-1].strip():  # Last line wasn't blank
            cleaned_lines.append('')  # Add single blank line
    
    return '\n'.join(cleaned_lines)


def normalize_output(text: str, level: NormalizationLevel = NormalizationLevel.DEFAULT) -> str:
    """
    Normalize code execution output for robust comparison.
    
    Args:
        text: Raw output text from code execution
        level: Normalization aggressiveness
        
    Returns:
        Normalized text suitable for comparison
        
    Example:
        >>> actual = "Hello\\r\\nWorld\\r\\n\\r\\n"
        >>> normalize_output(actual, NormalizationLevel.DEFAULT)
        'Hello\\nWorld\\n'
    """
    if not isinstance(text, str):
        text = str(text)
    
    # Level 1: Always do line ending normalization (most important)
    text = normalize_line_endings(text)
    
    if level == NormalizationLevel.STRICT:
        return text
    
    # Level 2: Remove trailing whitespace from lines
    text = normalize_trailing_whitespace(text)
    
    # Strip leading/trailing whitespace from entire output
    text = text.strip()
    
    if level == NormalizationLevel.DEFAULT:
        return text
    
    # Level 3: Normalize internal whitespace (spaces, tabs)
    text = normalize_internal_whitespace(text)
    
    if level == NormalizationLevel.LENIENT:
        return text
    
    # Level 4: Collapse consecutive empty lines
    text = normalize_empty_lines(text)
    
    return text


def compare_outputs(
    actual: str,
    expected: str,
    level: NormalizationLevel = NormalizationLevel.DEFAULT,
    return_diff: bool = False
) -> bool | Tuple[bool, str]:
    """
    Compare code execution outputs with configurable normalization.
    
    Args:
        actual: Actual output from code execution
        expected: Expected output from test case
        level: Normalization level for comparison
        return_diff: If True, return (matches, normalized_diff)
        
    Returns:
        Boolean indicating match, or (matches, diff) tuple if return_diff=True
        
    Example:
        >>> actual = "Hello\\r\\nWorld"
        >>> expected = "Hello\\nWorld"
        >>> compare_outputs(actual, expected)
        True
    """
    # Normalize both outputs
    actual_normalized = normalize_output(actual, level)
    expected_normalized = normalize_output(expected, level)
    
    matches = actual_normalized == expected_normalized
    
    if return_diff:
        diff = _generate_diff(actual_normalized, expected_normalized) if not matches else ""
        return matches, diff
    
    return matches


def _generate_diff(actual: str, expected: str) -> str:
    """Generate a simple diff showing differences."""
    actual_lines = actual.split('\n')
    expected_lines = expected.split('\n')
    
    diff_lines = []
    max_lines = max(len(actual_lines), len(expected_lines))
    
    for i in range(max_lines):
        actual_line = actual_lines[i] if i < len(actual_lines) else "<missing>"
        expected_line = expected_lines[i] if i < len(expected_lines) else "<missing>"
        
        if actual_line != expected_line:
            diff_lines.append(f"Line {i+1}:")
            diff_lines.append(f"  Actual  : {repr(actual_line)}")
            diff_lines.append(f"  Expected: {repr(expected_line)}")
    
    return '\n'.join(diff_lines)


def analyze_output_differences(actual: str, expected: str) -> dict:
    """
    Analyze differences between actual and expected output.
    
    Helps identify what type of normalization would fix the mismatch.
    
    Args:
        actual: Actual output
        expected: Expected output
        
    Returns:
        Dictionary with analysis of differences
        
    Example:
        >>> analysis = analyze_output_differences(
        ...     "Hello  World\\r\\n",
        ...     "Hello World\\n"
        ... )
        >>> analysis["issues"]
        ['line_ending_mismatch', 'whitespace_difference']
    """
    analysis = {
        "matches_exact": actual == expected,
        "issues": [],
        "suggestion": None,
    }
    
    if actual == expected:
        analysis["suggestion"] = "Outputs match exactly"
        return analysis
    
    # Check for line ending issues
    if actual.replace('\r\n', '\n').replace('\r', '\n') != expected:
        if '\r' in actual and '\r' not in expected:
            analysis["issues"].append("line_ending_mismatch")
    
    # Check for whitespace issues
    actual_no_space = actual.replace(' ', '').replace('\t', '')
    expected_no_space = expected.replace(' ', '').replace('\t', '')
    if actual_no_space == expected_no_space and actual != expected:
        analysis["issues"].append("whitespace_difference")
    
    # Check for empty line issues
    actual_lines = [l for l in actual.split('\n') if l.strip()]
    expected_lines = [l for l in expected.split('\n') if l.strip()]
    if actual_lines == expected_lines and actual != expected:
        analysis["issues"].append("empty_line_difference")
    
    # Check for trailing whitespace issues
    actual_stripped = '\n'.join(l.rstrip() for l in actual.split('\n'))
    if actual_stripped == expected:
        analysis["issues"].append("trailing_whitespace")
    
    # Suggest appropriate normalization level
    if not analysis["issues"]:
        analysis["suggestion"] = "Outputs differ fundamentally (not whitespace-related)"
    elif "line_ending_mismatch" in analysis["issues"]:
        analysis["suggestion"] = "Use NormalizationLevel.DEFAULT or higher"
    elif "whitespace_difference" in analysis["issues"]:
        analysis["suggestion"] = "Use NormalizationLevel.LENIENT"
    elif "empty_line_difference" in analysis["issues"]:
        analysis["suggestion"] = "Use NormalizationLevel.VERY_LENIENT"
    else:
        analysis["suggestion"] = "Use NormalizationLevel.STRICT"
    
    return analysis


class OutputValidator:
    """
    Helper class for validating code execution output against test cases.
    
    Provides detailed feedback on mismatches and suggestions for fixes.
    """
    
    def __init__(self, normalization_level: NormalizationLevel = NormalizationLevel.DEFAULT):
        """
        Initialize validator.
        
        Args:
            normalization_level: How strictly to compare outputs
        """
        self.level = normalization_level
    
    def validate(self, actual: str, expected: str) -> dict:
        """
        Validate actual output against expected.
        
        Args:
            actual: Actual code execution output
            expected: Expected output
            
        Returns:
            Dictionary with:
            - passed: Boolean indicating match
            - normalized_actual: Normalized actual output
            - normalized_expected: Normalized expected output
            - diff: Text diff if not matching
            - analysis: Analysis of differences
        """
        actual_norm = normalize_output(actual, self.level)
        expected_norm = normalize_output(expected, self.level)
        
        passed = actual_norm == expected_norm
        
        return {
            "passed": passed,
            "normalized_actual": actual_norm,
            "normalized_expected": expected_norm,
            "diff": "" if passed else _generate_diff(actual_norm, expected_norm),
            "analysis": analyze_output_differences(actual, expected) if not passed else None,
        }


# Utility for scenario execution
def get_validator_for_scenario(scenario_mode: str) -> OutputValidator:
    """
    Get appropriate output validator for scenario type.
    
    Args:
        scenario_mode: "learning", "practice", or "challenge"
        
    Returns:
        OutputValidator with appropriate settings
    """
    # Learning mode: very lenient (focus on understanding)
    if scenario_mode == "learning":
        return OutputValidator(NormalizationLevel.VERY_LENIENT)
    
    # Practice mode: moderately strict (teach good practices)
    elif scenario_mode == "practice":
        return OutputValidator(NormalizationLevel.LENIENT)
    
    # Challenge mode: strict (real-world requirement)
    else:  # challenge
        return OutputValidator(NormalizationLevel.DEFAULT)
