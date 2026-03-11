"""
VORTRIQ Logging Configuration
Structured logging with separate handlers for app events and errors.
Logs are written to /logs/app.log and /logs/errors.log.
"""

import logging
import logging.config
import os


def setup_logging(log_dir: str = "logs") -> None:
    """
    Configure the root logger with console + rotating-file handlers.

    Args:
        log_dir: Directory where log files will be stored.
    """
    os.makedirs(log_dir, exist_ok=True)

    app_log = os.path.join(log_dir, "app.log")
    error_log = os.path.join(log_dir, "errors.log")

    LOGGING_CONFIG: dict = {
        "version": 1,
        "disable_existing_loggers": False,
        "formatters": {
            "standard": {
                "format": "%(asctime)s [%(levelname)s] %(name)s: %(message)s",
                "datefmt": "%Y-%m-%d %H:%M:%S",
            },
            "detailed": {
                "format": (
                    "%(asctime)s [%(levelname)s] %(name)s "
                    "(%(filename)s:%(lineno)d): %(message)s"
                ),
                "datefmt": "%Y-%m-%d %H:%M:%S",
            },
        },
        "handlers": {
            "console": {
                "class": "logging.StreamHandler",
                "level": "INFO",
                "formatter": "standard",
                "stream": "ext://sys.stdout",
            },
            "app_file": {
                "class": "logging.handlers.RotatingFileHandler",
                "level": "INFO",
                "formatter": "standard",
                "filename": app_log,
                "maxBytes": 10 * 1024 * 1024,  # 10 MB
                "backupCount": 5,
                "encoding": "utf-8",
            },
            "error_file": {
                "class": "logging.handlers.RotatingFileHandler",
                "level": "ERROR",
                "formatter": "detailed",
                "filename": error_log,
                "maxBytes": 10 * 1024 * 1024,  # 10 MB
                "backupCount": 5,
                "encoding": "utf-8",
            },
        },
        "loggers": {
            # App loggers
            "app": {
                "level": "INFO",
                "handlers": ["console", "app_file", "error_file"],
                "propagate": False,
            },
            "uvicorn": {
                "level": "INFO",
                "handlers": ["console", "app_file"],
                "propagate": False,
            },
            "uvicorn.error": {
                "level": "ERROR",
                "handlers": ["console", "error_file"],
                "propagate": False,
            },
            "uvicorn.access": {
                "level": "INFO",
                "handlers": ["console", "app_file"],
                "propagate": False,
            },
            "sqlalchemy.engine": {
                "level": "WARNING",
                "handlers": ["app_file"],
                "propagate": False,
            },
        },
        "root": {
            "level": "INFO",
            "handlers": ["console", "app_file", "error_file"],
        },
    }

    logging.config.dictConfig(LOGGING_CONFIG)
    logging.getLogger("app").info("Logging initialised — app=%s | errors=%s", app_log, error_log)


# ── Event loggers used throughout the app ─────────────────────────────────

def get_logger(name: str) -> logging.Logger:
    """Return a child logger under the 'app' hierarchy."""
    return logging.getLogger(f"app.{name}")


# Pre-built loggers for common subsystems
auth_logger = get_logger("auth")
execution_logger = get_logger("execution")
scenario_logger = get_logger("scenario")
system_logger = get_logger("system")
