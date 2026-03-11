"""
Project Executor — runs multi-file projects in a temp directory.
Writes all project files, then executes the entry file.
Supports python, javascript, java, cpp.
"""

import json
import os
import shutil
import sys
import tempfile
import time
from pathlib import Path
from typing import Dict, Any

from app.config import settings
from app.execution import python_runner, javascript_runner, java_runner, cpp_runner

_RUNNERS = {
    "python": python_runner,
    "javascript": javascript_runner,
    "java": java_runner,
    "cpp": cpp_runner,
}


def execute_project(
    project_files: Dict[str, str],
    entry_file: str,
    language: str = "python",
    timeout: int | None = None,
    max_output: int | None = None,
) -> Dict[str, Any]:
    """
    Write all project_files to a temp directory, then execute entry_file.

    Args:
        project_files: { "filename.py": "code content", ... }
        entry_file:    which file to run (must be a key in project_files)
        language:      execution language key
        timeout:       seconds; defaults to settings.EXECUTION_TIMEOUT
        max_output:    bytes cap; defaults to settings.MAX_OUTPUT_SIZE

    Returns:
        { "output": str, "error": str, "status": str, "execution_time": float }
    """
    if timeout is None:
        timeout = settings.EXECUTION_TIMEOUT
    if max_output is None:
        max_output = settings.MAX_OUTPUT_SIZE

    language = language.lower()
    runner = _RUNNERS.get(language, python_runner)

    temp_dir = tempfile.mkdtemp(prefix="vortriq_proj_")
    try:
        # Write all project files into the temp directory
        for filename, content in project_files.items():
            dest = os.path.join(temp_dir, filename)
            # Allow one level of sub-directory (e.g. "utils/helpers.py")
            os.makedirs(os.path.dirname(dest), exist_ok=True)
            Path(dest).write_text(content, encoding="utf-8")

        entry_path = os.path.join(temp_dir, entry_file)
        if not os.path.exists(entry_path):
            return {
                "output": "",
                "error": f"Entry file '{entry_file}' not found in project files.",
                "status": "error",
                "execution_time": 0.0,
            }

        entry_code = Path(entry_path).read_text(encoding="utf-8")

        start = time.time()

        # For Python: inject sys.path so relative imports work from temp_dir
        if language == "python":
            injected = f"import sys\nsys.path.insert(0, {repr(temp_dir)})\n" + entry_code
            result = runner.run(
                code=injected,
                stdin_text="",
                timeout=timeout,
                max_output=max_output,
            )
        elif language in ("java", "cpp"):
            # For compiled languages: runner already manages its own temp dir.
            # Pass the entry code directly.
            result = runner.run(
                code=entry_code,
                stdin_text="",
                timeout=timeout,
                max_output=max_output,
            )
        else:
            # JavaScript: inject process.chdir so relative requires work
            injected = f"process.chdir({repr(temp_dir)});\n" + entry_code
            result = runner.run(
                code=injected,
                stdin_text="",
                timeout=timeout,
                max_output=max_output,
            )

        result["execution_time"] = round(time.time() - start, 3)
        return result

    except Exception as exc:
        return {
            "output": "",
            "error": f"Project execution error: {exc}",
            "status": "sandbox_error",
            "execution_time": 0.0,
        }
    finally:
        shutil.rmtree(temp_dir, ignore_errors=True)
