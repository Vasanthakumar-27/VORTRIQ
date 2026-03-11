"""
Execution runners package.
Each module exposes a single ``run(code, stdin_text, timeout, max_output)``
function that returns a standardised dict::

    {
        "output": str,
        "error":  str,
        "status": "success" | "error" | "timeout" | "sandbox_error",
    }
"""
