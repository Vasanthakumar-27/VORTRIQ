"""
Python Runner
=============
Writes user code to a .py temp file and executes it with the system Python
interpreter.  Works locally and inside Docker (Python-only container).

Docker usage (optional):
    If DOCKER_AVAILABLE is True and the image ``vortriq-python-sandbox:latest``
    exists the code is run inside an isolated container with no network access,
    limited memory and CPU.  Falls back to local execution automatically.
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
    docker_image: str = "",
) -> dict:
    """
    Execute Python code with truncation tracking.

    Parameters
    ----------
    code        : Source code string.
    stdin_text  : Optional stdin piped to the process.
    timeout     : Seconds before the process is killed.
    max_output  : Maximum characters returned from stdout/stderr.
    docker_image: Optional Docker image name.  If non-empty and Docker is
                  reachable, execution happens inside a container.

    Returns
    -------
    dict with keys: 
        - output: Truncated stdout
        - error: Truncated stderr
        - status: success, error, timeout, or sandbox_error
        - was_truncated: bool (whether output was truncated)
        - truncation_warning: str or None (warning message if truncated)
        - original_output_size: int or None (actual output size)
    """
    temp_file = None
    try:
        with tempfile.NamedTemporaryFile(
            mode="w", suffix=".py", delete=False, dir=tempfile.gettempdir()
        ) as f:
            temp_file = f.name
            f.write(code)

        if docker_image:
            result = _run_docker(temp_file, docker_image, stdin_text, timeout)
        else:
            result = _run_local(temp_file, stdin_text, timeout)

        # ✅ NEW: Track original sizes before truncation
        original_output_len = len(result.get("output") or "")
        original_error_len = len(result.get("error") or "")
        
        # Truncate output
        result["output"] = (result.get("output") or "")[:max_output]
        result["error"] = (result.get("error") or "")[:max_output]
        
        # ✅ NEW: Add truncation tracking
        was_truncated = (original_output_len > max_output or 
                        original_error_len > max_output)
        result["was_truncated"] = was_truncated
        
        if was_truncated:
            result["truncation_warning"] = (
                f"⚠️ Output exceeded {max_output} characters and was truncated. "
                f"Actual stdout: {original_output_len} chars, "
                f"Actual stderr: {original_error_len} chars. "
                f"(This may affect test results if hidden lines contained critical output)"
            )
            result["original_output_size"] = max(original_output_len, original_error_len)
        else:
            result["truncation_warning"] = None
            result["original_output_size"] = None
        
        return result

    except Exception as exc:
        logger.exception("python_runner: unexpected error")
        return {
            "output": "", 
            "error": f"Sandbox error: {exc}", 
            "status": "sandbox_error",
            "was_truncated": False,
            "truncation_warning": None,
            "original_output_size": None,
        }
    finally:
        _cleanup(temp_file)


# ── Helpers ────────────────────────────────────────────────────────────────

def _run_local(script: str, stdin_text: str, timeout: int) -> dict:
    try:
        proc = subprocess.Popen(
            ["python", script],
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
        return {"output": "", "error": "python interpreter not found", "status": "error"}


def _run_docker(script: str, image: str, stdin_text: str, timeout: int) -> dict:
    temp_dir = os.path.dirname(script)
    script_name = os.path.basename(script)
    cmd = [
        "docker", "run", "--rm",
        "-v", f"{temp_dir}:/code",
        "--memory", "128m",
        "--cpus", "1",
        "--network", "none",
        image, "python", f"/code/{script_name}",
    ]
    try:
        proc = subprocess.Popen(
            cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE,
            stdin=subprocess.PIPE, text=True,
        )
        try:
            out, err = proc.communicate(input=stdin_text or None, timeout=timeout + 5)
            status = "success" if proc.returncode == 0 else "error"
            return {"output": out, "error": err, "status": status}
        except subprocess.TimeoutExpired:
            proc.kill()
            proc.communicate()
            return {"output": "", "error": f"Execution timeout ({timeout}s)", "status": "timeout"}
    except Exception as exc:
        logger.warning("Docker execution failed (%s); falling back to local", exc)
        return _run_local(script, stdin_text, timeout)


def _cleanup(path: str | None) -> None:
    if path:
        try:
            os.unlink(path)
        except Exception:
            pass
