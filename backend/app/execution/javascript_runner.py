"""
JavaScript / Node.js Runner
============================
Writes user code to a .js temp file and executes it with Node.js.

Requirements: ``node`` must be on PATH.
"""

import os
import subprocess
import tempfile
import logging

logger = logging.getLogger(__name__)


def run(
    code: str,
    stdin_text: str = "",
    timeout: int = 5,
    max_output: int = 10_000,
    **_kwargs,
) -> dict:
    """
    Execute JavaScript (Node.js) code.

    Parameters
    ----------
    code       : JavaScript source code.
    stdin_text : Optional stdin data.
    timeout    : Seconds before kill.
    max_output : Max characters of output returned.

    Returns
    -------
    dict with keys: output, error, status
    """
    temp_file = None
    try:
        with tempfile.NamedTemporaryFile(
            mode="w", suffix=".js", delete=False, dir=tempfile.gettempdir()
        ) as f:
            temp_file = f.name
            f.write(code)

        result = _run_local(temp_file, stdin_text, timeout)
        result["output"] = (result.get("output") or "")[:max_output]
        result["error"] = (result.get("error") or "")[:max_output]
        return result

    except Exception as exc:
        logger.exception("javascript_runner: unexpected error")
        return {"output": "", "error": f"Sandbox error: {exc}", "status": "sandbox_error"}
    finally:
        _cleanup(temp_file)


# ── Helpers ────────────────────────────────────────────────────────────────

def _run_local(script: str, stdin_text: str, timeout: int) -> dict:
    try:
        proc = subprocess.Popen(
            ["node", script],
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
    except FileNotFoundError:
        return {
            "output": "",
            "error": "Node.js (node) not found. Please install Node.js.",
            "status": "error",
        }


def _cleanup(path: str | None) -> None:
    if path:
        try:
            os.unlink(path)
        except Exception:
            pass
