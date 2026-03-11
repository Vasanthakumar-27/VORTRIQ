"""
C++ Runner
===========
Writes user code to ``main.cpp`` in an isolated temp directory, compiles it
with ``g++ -O2 -std=c++17``, then executes the resulting binary.

Requirements: ``g++`` must be on PATH (part of GCC / MinGW on Windows).

Security notes
--------------
- The temp directory and compiled binary are always deleted after execution.
- Compilation and execution each get independent timeouts.
- No network, no filesystem access outside the temp dir enforced at OS level
  (no Docker here — rely on timeout + cleanup).
"""

import os
import subprocess
import tempfile
import shutil
import logging
import sys

logger = logging.getLogger(__name__)

# On Windows the compiled binary is an .exe; on POSIX it's just "main"
_IS_WINDOWS = sys.platform == "win32"
_BINARY_NAME = "main.exe" if _IS_WINDOWS else "main"


def run(
    code: str,
    stdin_text: str = "",
    timeout: int = 10,
    max_output: int = 10_000,
    **_kwargs,
) -> dict:
    """
    Compile and execute C++ code.

    Parameters
    ----------
    code       : C++ source code.
    stdin_text : Optional stdin.
    timeout    : Seconds (applied to both compile and run independently).
    max_output : Max output characters returned.

    Returns
    -------
    dict with keys: output, error, status
    """
    temp_dir = None
    try:
        temp_dir = tempfile.mkdtemp()
        src_path = os.path.join(temp_dir, "main.cpp")
        bin_path = os.path.join(temp_dir, _BINARY_NAME)
        with open(src_path, "w") as f:
            f.write(code)

        # Compile
        compile_result = _compile(src_path, bin_path, timeout)
        if compile_result["status"] != "success":
            return compile_result

        # Run
        result = _execute(bin_path, stdin_text, timeout)
        result["output"] = (result.get("output") or "")[:max_output]
        result["error"] = (result.get("error") or "")[:max_output]
        return result

    except Exception as exc:
        logger.exception("cpp_runner: unexpected error")
        return {"output": "", "error": f"Sandbox error: {exc}", "status": "sandbox_error"}
    finally:
        _cleanup(temp_dir)


# ── Helpers ────────────────────────────────────────────────────────────────

def _compile(src: str, out: str, timeout: int) -> dict:
    try:
        proc = subprocess.run(
            ["g++", "-O2", "-std=c++17", src, "-o", out],
            capture_output=True,
            text=True,
            timeout=timeout,
        )
        if proc.returncode != 0:
            return {"output": "", "error": proc.stderr, "status": "error"}
        return {"output": "", "error": "", "status": "success"}
    except FileNotFoundError:
        return {
            "output": "",
            "error": "g++ not found. Please install GCC (MinGW on Windows).",
            "status": "error",
        }
    except subprocess.TimeoutExpired:
        return {"output": "", "error": f"Compilation timeout ({timeout}s)", "status": "timeout"}


def _execute(binary: str, stdin_text: str, timeout: int) -> dict:
    try:
        proc = subprocess.Popen(
            [binary],
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
            stdin=subprocess.PIPE,
            text=True,
        )
        try:
            out, err = proc.communicate(input=stdin_text or None, timeout=timeout)
            status = "success" if proc.returncode == 0 else "error"
            return {"output": out, "error": err, "status": status}
        except subprocess.TimeoutExpired:
            proc.kill()
            proc.communicate()
            return {"output": "", "error": f"Execution timeout ({timeout}s)", "status": "timeout"}
    except Exception as exc:
        return {"output": "", "error": f"Runtime error: {exc}", "status": "error"}


def _cleanup(path: str | None) -> None:
    if path and os.path.isdir(path):
        try:
            shutil.rmtree(path)
        except Exception:
            pass
