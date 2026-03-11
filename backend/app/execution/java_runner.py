"""
Java Runner
============
Writes user code to ``Main.java`` in an isolated temp directory, compiles it
with ``javac``, then runs ``java Main``.

Requirements: ``javac`` and ``java`` must be on PATH (JDK installed).

Notes
-----
- The public class in the submitted code **must** be named ``Main`` so the
  file name matches.  We silently enforce this by renaming any top-level
  ``public class <Foo>`` to ``Main`` via a simple text replacement when
  the file is written.
- The temp directory (and all compiled .class files) are deleted after
  execution.
"""

import os
import re
import subprocess
import tempfile
import shutil
import logging

logger = logging.getLogger(__name__)


def run(
    code: str,
    stdin_text: str = "",
    timeout: int = 10,
    max_output: int = 10_000,
    **_kwargs,
) -> dict:
    """
    Compile and execute Java code.

    Parameters
    ----------
    code       : Java source code.  The class containing ``main`` is renamed
                 to ``Main`` automatically.
    stdin_text : Optional stdin.
    timeout    : Seconds before the process is killed (compilation + runtime
                 each get ``timeout`` seconds independently).
    max_output : Max output characters.

    Returns
    -------
    dict with keys: output, error, status
    """
    temp_dir = None
    try:
        temp_dir = tempfile.mkdtemp()
        # Normalise to class name Main
        normalised = _normalise_class_name(code)
        src_path = os.path.join(temp_dir, "Main.java")
        with open(src_path, "w") as f:
            f.write(normalised)

        # Compile
        compile_result = _compile(src_path, temp_dir, timeout)
        if compile_result["status"] != "success":
            return compile_result

        # Run
        result = _execute(temp_dir, stdin_text, timeout)
        result["output"] = (result.get("output") or "")[:max_output]
        result["error"] = (result.get("error") or "")[:max_output]
        return result

    except Exception as exc:
        logger.exception("java_runner: unexpected error")
        return {"output": "", "error": f"Sandbox error: {exc}", "status": "sandbox_error"}
    finally:
        _cleanup(temp_dir)


# ── Helpers ────────────────────────────────────────────────────────────────

_CLASS_RE = re.compile(r"\bpublic\s+class\s+\w+")


def _normalise_class_name(code: str) -> str:
    """Rename the first public class to Main."""
    return _CLASS_RE.sub("public class Main", code, count=1)


def _compile(src_path: str, work_dir: str, timeout: int) -> dict:
    try:
        proc = subprocess.run(
            ["javac", src_path],
            capture_output=True,
            text=True,
            cwd=work_dir,
            timeout=timeout,
        )
        if proc.returncode != 0:
            return {"output": "", "error": proc.stderr, "status": "error"}
        return {"output": "", "error": "", "status": "success"}
    except FileNotFoundError:
        return {
            "output": "",
            "error": "javac not found. Please install a JDK.",
            "status": "error",
        }
    except subprocess.TimeoutExpired:
        return {"output": "", "error": f"Compilation timeout ({timeout}s)", "status": "timeout"}


def _execute(work_dir: str, stdin_text: str, timeout: int) -> dict:
    try:
        proc = subprocess.Popen(
            ["java", "Main"],
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
            stdin=subprocess.PIPE,
            text=True,
            cwd=work_dir,
        )
        try:
            out, err = proc.communicate(input=stdin_text or None, timeout=timeout)
            status = "success" if proc.returncode == 0 else "error"
            return {"output": out, "error": err, "status": status}
        except subprocess.TimeoutExpired:
            proc.kill()
            proc.communicate()
            return {"output": "", "error": f"Execution timeout ({timeout}s)", "status": "timeout"}
    except FileNotFoundError:
        return {"output": "", "error": "java not found. Please install a JDK.", "status": "error"}


def _cleanup(path: str | None) -> None:
    if path and os.path.isdir(path):
        try:
            shutil.rmtree(path)
        except Exception:
            pass
