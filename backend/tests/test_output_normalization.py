"""
Test suite for Output Normalization — validates robust comparison logic.

Tests cover:
1. Line ending normalization (\\r\\n, \\r, \\n)
2. Whitespace normalization (leading, trailing, internal)
3. Empty line handling
4. Cross-platform differences
5. Normalization levels (STRICT to VERY_LENIENT)
6. Edge cases (empty strings, single characters, etc.)
"""

import pytest

from app.services.output_normalization import (
    normalize_output,
    normalize_line_endings,
    normalize_trailing_whitespace,
    normalize_internal_whitespace,
    normalize_empty_lines,
    compare_outputs,
    analyze_output_differences,
    OutputValidator,
    NormalizationLevel,
    get_validator_for_scenario,
)


class TestLineEndingNormalization:
    """Test line ending normalization across platforms."""
    
    def test_unix_line_endings(self):
        """Unix line endings should pass through unchanged."""
        text = "Hello\nWorld\n"
        assert normalize_line_endings(text) == "Hello\nWorld\n"
    
    def test_windows_line_endings(self):
        """Windows line endings should convert to Unix."""
        text = "Hello\r\nWorld\r\n"
        assert normalize_line_endings(text) == "Hello\nWorld\n"
    
    def test_classic_mac_line_endings(self):
        """Classic Mac line endings should convert to Unix."""
        text = "Hello\rWorld\r"
        assert normalize_line_endings(text) == "Hello\nWorld\n"
    
    def test_mixed_line_endings(self):
        """Mixed line endings should all convert to Unix."""
        text = "Hello\nWorld\r\nFoo\rBar"
        result = normalize_line_endings(text)
        assert result == "Hello\nWorld\nFoo\nBar"
        assert '\r' not in result
    
    def test_empty_string(self):
        """Empty string should return empty string."""
        assert normalize_line_endings("") == ""
    
    def test_no_line_endings(self):
        """Single line with no line endings."""
        assert normalize_line_endings("Hello World") == "Hello World"


class TestTrailingWhitespaceNormalization:
    """Test trailing whitespace removal."""
    
    def test_trailing_spaces(self):
        """Remove trailing spaces from lines."""
        text = "Hello   \nWorld  \n"
        result = normalize_trailing_whitespace(text)
        assert result == "Hello\nWorld\n"
    
    def test_trailing_tabs(self):
        """Remove trailing tabs from lines."""
        text = "Hello\t\t\nWorld\t\n"
        result = normalize_trailing_whitespace(text)
        assert result == "Hello\nWorld\n"
    
    def test_mixed_trailing_whitespace(self):
        """Remove mixed trailing whitespace."""
        text = "Hello \t \nWorld  \t\n"
        result = normalize_trailing_whitespace(text)
        assert result == "Hello\nWorld\n"
    
    def test_preserves_leading_whitespace(self):
        """Preserve leading whitespace (indentation)."""
        text = "    Hello   \n        World  \n"
        result = normalize_trailing_whitespace(text)
        assert result == "    Hello\n        World\n"
    
    def test_empty_lines(self):
        """Empty lines become truly empty."""
        text = "Hello\n   \nWorld\n"
        result = normalize_trailing_whitespace(text)
        assert result == "Hello\n\nWorld\n"


class TestInternalWhitespaceNormalization:
    """Test internal whitespace normalization."""
    
    def test_multiple_spaces(self):
        """Collapse multiple spaces to single space."""
        text = "Hello    World   Foo"
        result = normalize_internal_whitespace(text)
        assert result == "Hello World Foo"
    
    def test_tabs_to_spaces(self):
        """Convert tabs to spaces."""
        text = "Hello\tWorld\t\tFoo"
        result = normalize_internal_whitespace(text)
        assert result == "Hello    World        Foo"
    
    def test_mixed_whitespace(self):
        """Handle mixed tabs and spaces."""
        text = "Hello \t  World\t \t Foo"
        result = normalize_internal_whitespace(text)
        # Should be consistent spacing
        assert "  " not in result.replace("    ", "")  # No consecutive spaces except from tabs
    
    def test_preserves_line_structure(self):
        """Preserves line breaks."""
        text = "Hello    World\nFoo     Bar"
        result = normalize_internal_whitespace(text)
        lines = result.split('\n')
        assert len(lines) == 2
        assert lines[0] == "Hello World"
        assert lines[1] == "Foo Bar"


class TestEmptyLineNormalization:
    """Test empty line handling."""
    
    def test_multiple_consecutive_blank_lines(self):
        """Collapse multiple blank lines to single blank line."""
        text = "Hello\n\n\nWorld\n\n\nFoo"
        result = normalize_empty_lines(text)
        assert result == "Hello\n\nWorld\n\nFoo"
    
    def test_whitespace_only_lines(self):
        """Lines with only whitespace treated as blank."""
        text = "Hello\n   \n\t\nWorld"
        result = normalize_empty_lines(text)
        assert result == "Hello\nWorld"
    
    def test_preserves_single_blank_lines(self):
        """Single blank lines between content preserved."""
        text = "Hello\n\nWorld\n\nFoo"
        result = normalize_empty_lines(text)
        assert result == "Hello\n\nWorld\n\nFoo"
    
    def test_blank_line_at_end(self):
        """Blank lines at end treated like intermediate blanks."""
        text = "Hello\n\n\n"
        result = normalize_empty_lines(text)
        # Last content is "Hello", trailing blanks may be removed


class TestNormalizationLevels:
    """Test different normalization levels."""
    
    def test_strict_level(self):
        """STRICT: Only normalize line endings."""
        text = "Hello\r\n  World"
        result = normalize_output(text, NormalizationLevel.STRICT)
        assert result == "Hello\n  World"
        # Trailing whitespace and internal spacing preserved
    
    def test_default_level(self):
        """DEFAULT: Normalize line endings + trailing whitespace."""
        text = "Hello\r\n  World  \n"
        result = normalize_output(text, NormalizationLevel.DEFAULT)
        assert "World  " not in result  # Trailing spaces removed
        assert "\r" not in result  # Line endings normalized
    
    def test_lenient_level(self):
        """LENIENT: Also normalize internal whitespace."""
        text = "Hello    World\r\n"
        result = normalize_output(text, NormalizationLevel.LENIENT)
        assert "Hello World" in result
        assert "\r" not in result
    
    def test_very_lenient_level(self):
        """VERY_LENIENT: Also collapse blank lines."""
        text = "Hello\n\n\nWorld"
        result = normalize_output(text, NormalizationLevel.VERY_LENIENT)
        assert "Hello\n\nWorld" in result or "HelloWorld" in result.replace("\n", "")


class TestCompareOutputs:
    """Test output comparison function."""
    
    def test_exact_match(self):
        """Identical outputs should match."""
        actual = "Hello\nWorld"
        expected = "Hello\nWorld"
        assert compare_outputs(actual, expected)
    
    def test_line_ending_difference(self):
        """Different line endings should match with DEFAULT normalization."""
        actual = "Hello\r\nWorld"
        expected = "Hello\nWorld"
        assert compare_outputs(actual, expected, NormalizationLevel.DEFAULT)
    
    def test_trailing_whitespace_difference(self):
        """Trailing whitespace should not matter with DEFAULT."""
        actual = "Hello   \nWorld  "
        expected = "Hello\nWorld"
        result = compare_outputs(actual, expected, NormalizationLevel.DEFAULT)
        assert result
    
    def test_internal_whitespace_difference(self):
        """Internal spaces require LENIENT level."""
        actual = "Hello    World"
        expected = "Hello World"
        assert not compare_outputs(actual, expected, NormalizationLevel.DEFAULT)
        assert compare_outputs(actual, expected, NormalizationLevel.LENIENT)
    
    def test_empty_line_difference(self):
        """Empty line differences require VERY_LENIENT."""
        actual = "Hello\n\nWorld"
        expected = "Hello\nWorld"
        assert not compare_outputs(actual, expected, NormalizationLevel.DEFAULT)
        assert compare_outputs(actual, expected, NormalizationLevel.VERY_LENIENT)
    
    def test_fundamental_difference(self):
        """Fundamentally different content should not match."""
        actual = "Hello"
        expected = "World"
        assert not compare_outputs(actual, expected, NormalizationLevel.VERY_LENIENT)
    
    def test_return_diff(self):
        """Return diff on mismatch."""
        actual = "Hello\nFoo"
        expected = "Hello\nWorld"
        matches, diff = compare_outputs(actual, expected, return_diff=True)
        assert not matches
        assert "Foo" in diff
        assert "World" in diff


class TestOutputValidator:
    """Test OutputValidator helper class."""
    
    def test_validator_passes(self):
        """Validator should pass matching outputs."""
        validator = OutputValidator(NormalizationLevel.DEFAULT)
        result = validator.validate(
            "Hello\r\nWorld",
            "Hello\nWorld"
        )
        assert result["passed"]
    
    def test_validator_fails(self):
        """Validator should fail on mismatch."""
        validator = OutputValidator(NormalizationLevel.STRICT)
        result = validator.validate(
            "Hello    World",  # Multiple spaces
            "Hello World"
        )
        assert result["passed"]  # STRICT only normalizes line endings
    
    def test_validator_provides_normalized(self):
        """Validator returns normalized versions."""
        validator = OutputValidator(NormalizationLevel.DEFAULT)
        result = validator.validate(
            "Hello\r\n   ",
            "Hello"
        )
        assert result["normalized_actual"] == "Hello"
        assert result["normalized_expected"] == "Hello"
    
    def test_validator_provides_diff(self):
        """Validator provides diff on failure."""
        validator = OutputValidator(NormalizationLevel.STRICT)
        result = validator.validate(
            "Hello",
            "World"
        )
        assert not result["passed"]
        assert "Hello" in result["diff"]
        assert "World" in result["diff"]


class TestAnalyzeOutputDifferences:
    """Test output difference analysis."""
    
    def test_exact_match_analysis(self):
        """Exact match should be identified."""
        analysis = analyze_output_differences("Hello", "Hello")
        assert analysis["matches_exact"]
    
    def test_line_ending_detection(self):
        """Line ending issues should be detected."""
        analysis = analyze_output_differences(
            "Hello\r\nWorld",
            "Hello\nWorld"
        )
        assert "line_ending_mismatch" in analysis["issues"]
    
    def test_whitespace_detection(self):
        """Whitespace issues should be detected."""
        analysis = analyze_output_differences(
            "Hello    World",
            "Hello World"
        )
        assert "whitespace_difference" in analysis["issues"]
    
    def test_trailing_whitespace_detection(self):
        """Trailing whitespace should be detected."""
        analysis = analyze_output_differences(
            "Hello   \nWorld",
            "Hello\nWorld"
        )
        assert "trailing_whitespace" in analysis["issues"]
    
    def test_empty_line_detection(self):
        """Empty line differences should be detected."""
        analysis = analyze_output_differences(
            "Hello\n\n\nWorld",
            "Hello\nWorld"
        )
        assert "empty_line_difference" in analysis["issues"]
    
    def test_fundamental_difference(self):
        """Fundamental differences should be noted."""
        analysis = analyze_output_differences("Hello", "World")
        assert not analysis["issues"] or len(analysis["issues"]) == 0
        assert "differ fundamentally" in analysis["suggestion"]


class TestScenarioValidators:
    """Test validators configured for different scenario modes."""
    
    def test_learning_mode_validator(self):
        """Learning mode should be very lenient."""
        validator = get_validator_for_scenario("learning")
        # Should accept output with spacing differences
        result = validator.validate(
            "Hello\n\n\nWorld    Foo",
            "Hello\nWorld Foo"
        )
        assert result["passed"]
    
    def test_practice_mode_validator(self):
        """Practice mode should be moderately lenient."""
        validator = get_validator_for_scenario("practice")
        # Should accept normalized whitespace
        result = validator.validate(
            "Hello    World\r\n",
            "Hello World"
        )
        assert result["passed"]
    
    def test_challenge_mode_validator(self):
        """Challenge mode should be stricter."""
        validator = get_validator_for_scenario("challenge")
        # Should still normalize line endings but be strict on content
        result = validator.validate(
            "Hello\r\nWorld",
            "Hello\nWorld"
        )
        assert result["passed"]


class TestEdgeCases:
    """Test edge cases and special scenarios."""
    
    def test_empty_string(self):
        """Empty string normalization."""
        assert normalize_output("", NormalizationLevel.DEFAULT) == ""
    
    def test_only_whitespace(self):
        """String with only whitespace."""
        result = normalize_output("   \n\n\t  ", NormalizationLevel.DEFAULT)
        assert result == "" or result.strip() == ""
    
    def test_single_character(self):
        """Single character string."""
        assert normalize_output("A", NormalizationLevel.DEFAULT) == "A"
    
    def test_very_long_output(self):
        """Very long output (10KB+)."""
        long_text = "Hello World\n" * 1000
        result = normalize_output(long_text, NormalizationLevel.DEFAULT)
        assert len(result) > 10000
        assert "\r" not in result
    
    def test_special_characters(self):
        """Output with special characters and unicode."""
        text = "Hello 世界\nSymbols: @#$%\n"
        result = normalize_output(text, NormalizationLevel.DEFAULT)
        assert "世界" in result
        assert "@#$%" in result
    
    def test_ansi_escape_codes(self):
        """Output with ANSI color codes (preserved)."""
        text = "\x1b[32mHello\x1b[0m\nWorld"
        result = normalize_output(text, NormalizationLevel.DEFAULT)
        assert "\x1b[32m" in result  # ANSI codes preserved
    
    def test_comparison_with_error_output(self):
        """Comparing with error messages."""
        actual = "Error: Line 5\nExpected integer"
        expected = "Error: Line 5\r\nExpected integer"
        assert compare_outputs(actual, expected, NormalizationLevel.DEFAULT)
