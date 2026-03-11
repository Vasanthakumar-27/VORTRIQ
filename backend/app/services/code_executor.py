"""
Code Executor Service - Safely execute user code in isolation
Handles subprocess execution with timeouts and resource limits
Now with Docker container support
"""

import subprocess
import tempfile
import time
import os
import shutil
from pathlib import Path
from typing import Dict, Optional
import logging
import json

from app.config import settings
from app.execution import python_runner, javascript_runner, java_runner, cpp_runner

# Registry maps normalised language key → runner module
_RUNNERS = {
    "python":     python_runner,
    "javascript": javascript_runner,
    "java":       java_runner,
    "cpp":        cpp_runner,
}

SUPPORTED_LANGUAGES = list(_RUNNERS.keys())

# Aliases → canonical key
_ALIASES: Dict[str, str] = {
    "js":   "javascript",
    "node": "javascript",
    "c++":  "cpp",
    "c":    "cpp",
}

logger = logging.getLogger(__name__)

# Check if Docker is available
def _is_docker_available() -> bool:
    """Check if Docker is installed and accessible"""
    try:
        result = subprocess.run(
            ["docker", "--version"],
            capture_output=True,
            timeout=2
        )
        return result.returncode == 0
    except (FileNotFoundError, subprocess.TimeoutExpired):
        return False

DOCKER_AVAILABLE = _is_docker_available()
DOCKER_IMAGE_NAME = "vortriq-python-sandbox"
DOCKER_IMAGE_TAG = "latest"
DOCKER_IMAGE = f"{DOCKER_IMAGE_NAME}:{DOCKER_IMAGE_TAG}"


class CodeExecutor:
    """
    Service for executing Python code safely.

    Features:
    - Execution timeout (configured via settings.EXECUTION_TIMEOUT)
    - Memory limits (via Docker --memory flag)
    - No network access in Docker (--network none)
    - Output capture (stdout/stderr)
    - Temporary file cleanup
    """

    # Security constraints — pulled from app settings so they're configurable via .env
    @property
    def EXECUTION_TIMEOUT(self) -> int:
        return settings.EXECUTION_TIMEOUT

    @property
    def MAX_OUTPUT_SIZE(self) -> int:
        return settings.MAX_OUTPUT_SIZE

    @property
    def MEMORY_LIMIT_MB(self) -> int:
        return settings.MEMORY_LIMIT_MB

    # Class-level aliases kept for _run_local / _run_with_docker (static methods read them)
    _TIMEOUT: int = 5
    _MAX_OUTPUT: int = 10_000
    _MEMORY_MB: int = 128
    
    @staticmethod
    def execute(code: str, language: str = "python") -> Dict[str, any]:
        """
        Execute user code safely.

        Supports: python, javascript (node), java, cpp.
        Routes to the appropriate runner in app/execution/.

        Returns dict: output, error, execution_time, status
        """
        language = _ALIASES.get(language.lower(), language.lower())
        if language not in _RUNNERS:
            return {
                "output": "",
                "error": f"Language '{language}' is not supported. Supported: {', '.join(SUPPORTED_LANGUAGES)}.",
                "execution_time": 0.0,
                "status": "error"
            }

        start_time = time.time()
        try:
            runner = _RUNNERS[language]
            docker_img = DOCKER_IMAGE if (DOCKER_AVAILABLE and language == "python") else ""
            logger.info("Executing %s code via %s runner", language, language)
            result = runner.run(
                code,
                timeout=settings.EXECUTION_TIMEOUT,
                max_output=settings.MAX_OUTPUT_SIZE,
                docker_image=docker_img,
            )
            execution_time = time.time() - start_time
            return {
                "output": result.get("output", ""),
                "error": result.get("error", ""),
                "execution_time": round(execution_time, 3),
                "status": result.get("status", "error"),
            }
        except Exception as e:
            execution_time = time.time() - start_time
            logger.error("Code execution failed: %s", e)
            return {
                "output": "",
                "error": f"Sandbox error: {e}",
                "execution_time": round(execution_time, 3),
                "status": "sandbox_error",
            }
    
    @staticmethod
    def _run_with_timeout(script_path: str, language: str = "python") -> Dict[str, any]:
        """
        Run script with timeout protection.
        Tries Docker first if available (Python only), falls back to local execution.
        """
        # Try Docker execution first (Python only for now)
        if DOCKER_AVAILABLE and language == "python":
            result = CodeExecutor._run_with_docker(script_path)
            if result is not None:
                return result
            logger.warning("Docker execution failed, falling back to local execution")
        
        # Fall back to local execution via runner
        language = _ALIASES.get(language, language)
        runner = _RUNNERS.get(language, python_runner)
        return runner.run(code="", stdin_text="", timeout=settings.EXECUTION_TIMEOUT)

    @staticmethod
    def _run_local(script_path: str, language: str = "python", stdin_text: str = "") -> Dict[str, any]:
        """
        Low-level: run an already-written script via the appropriate runner.
        Used by execute_test_cases.
        """
        language = _ALIASES.get(language.lower(), language.lower())
        runner = _RUNNERS.get(language, python_runner)
        # Read the code back so we can pass it through the runner
        try:
            with open(script_path) as f:
                code = f.read()
        except Exception:
            code = ""
        return runner.run(
            code=code,
            stdin_text=stdin_text,
            timeout=settings.EXECUTION_TIMEOUT,
            max_output=settings.MAX_OUTPUT_SIZE,
        )

    @staticmethod
    def execute_test_cases(
        code: str,
        test_cases: list,
        language: str = "python"
    ) -> Dict[str, any]:
        """
        Run code once per test case (with stdin injection). Returns per-case results.
        
        test_cases: [{"input": str, "expected_output": str}]
        Returns: {"all_passed": bool, "results": [TestCaseResult-like dicts]}
        """
        results = []
        all_passed = True
        total_time = 0.0

        lang_key = _ALIASES.get(language.lower(), language.lower())
        runner = _RUNNERS.get(lang_key, python_runner)

        for tc in test_cases:
            stdin_text = tc.get("input", "")
            expected = (tc.get("expected_output") or "").strip()

            t0 = time.time()
            run_result = runner.run(
                code=code,
                stdin_text=stdin_text,
                timeout=settings.EXECUTION_TIMEOUT,
                max_output=settings.MAX_OUTPUT_SIZE,
            )
            run_result["execution_time"] = round(time.time() - t0, 3)

            actual = (run_result.get("output") or "").strip()
            case_passed = actual == expected and run_result.get("status") == "success"
            if not case_passed:
                all_passed = False

            exec_time = run_result.get("execution_time", 0.0) or 0.0
            total_time += exec_time

            results.append({
                "input": stdin_text,
                "expected": expected,
                "actual": actual,
                "passed": case_passed,
                "execution_time": round(exec_time, 3),
                "error": run_result.get("error", ""),
            })

        return {
            "all_passed": all_passed,
            "results": results,
            "total_execution_time": round(total_time, 3),
        }
    
    @staticmethod
    def _run_with_docker(script_path: str) -> Optional[Dict[str, any]]:
        """
        Run Python script inside Docker container.
        
        Args:
            script_path: Path to Python script on host
        
        Returns:
            Dict with output, error, and status, or None if Docker execution fails
        """
        try:
            # Get the temp directory and script file
            temp_dir = os.path.dirname(script_path)
            script_name = os.path.basename(script_path)
            
            # Docker run command with volume mount
            docker_cmd = [
                "docker",
                "run",
                "--rm",  # Remove container after execution
                "-v", f"{temp_dir}:/code",  # Mount temp directory
                "--memory", f"{settings.MEMORY_LIMIT_MB}m",  # Memory limit
                "--cpus", "1",  # CPU limit
                "--network", "none",  # No network access
                f"{DOCKER_IMAGE}",
                "python",
                f"/code/{script_name}"
            ]
            
            logger.info(f"Running Docker command: {' '.join(docker_cmd)}")
            
            # Run with timeout
            process = subprocess.Popen(
                docker_cmd,
                stdout=subprocess.PIPE,
                stderr=subprocess.PIPE,
                text=True
            )
            
            try:
                stdout, stderr = process.communicate(timeout=settings.EXECUTION_TIMEOUT)

                # Check if Docker daemon was running (before returning any result)
                if "failed to connect to the docker API" in stderr.lower() or \
                   "cannot connect to the docker daemon" in stderr.lower() or \
                   "docker: not found" in stderr.lower() or \
                   "the system cannot find the file specified" in stderr.lower():
                    logger.warning(f"Docker daemon not available, falling back to local execution")
                    return None  # Fall back to local execution
                
                status = "success" if process.returncode == 0 else "error"
                
                logger.info(f"Docker execution completed with status: {status}")
                
                return {
                    "output": stdout,
                    "error": stderr,
                    "status": status
                }
            
            except subprocess.TimeoutExpired:
                process.kill()
                try:
                    process.communicate(timeout=1)
                except subprocess.TimeoutExpired:
                    process.terminate()

                logger.warning("Docker execution timeout")
                return {
                    "output": "",
                    "error": f"Execution timeout exceeded ({settings.EXECUTION_TIMEOUT}s)",
                    "status": "timeout"
                }
        
        except Exception as e:
            error_str = str(e).lower()
            # If it's a connection error, fall back to local execution
            if "docker api" in error_str or "daemon" in error_str or "not found" in error_str:
                logger.warning(f"Docker not available, falling back to local: {str(e)[:100]}")
                return None
            
            logger.error(f"Docker execution failed: {str(e)}")
            return None
