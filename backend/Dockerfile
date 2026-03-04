# VORTRIQ Code Execution Sandbox
# Safe Python execution environment using Alpine Linux for minimal footprint

FROM python:3.10-alpine

# Set working directory
WORKDIR /workspace

# Install minimal dependencies (no external network access)
RUN apk add --no-cache \
    --virtual .build-deps \
    gcc \
    musl-dev && \
    apk add --no-cache \
    bash

# Create non-root user for security
RUN addgroup -g 1000 executor && \
    adduser -u 1000 -G executor -h /workspace -s /bin/sh -D executor

# Switch to non-root user
USER executor

# Copy user code (will be injected at runtime)
# Code is written to a temp file and executed

# Environment variables for security
ENV PYTHONUNBUFFERED=1 \
    PYTHONDONTWRITEBYTECODE=1 \
    PYTHONPATH=/workspace

# Health check
HEALTHCHECK --interval=5s --timeout=2s --retries=3 \
    CMD python -c "print('healthy')" || exit 1

# Default command - will be overridden
CMD ["python", "-c", "print('VORTRIQ Sandbox Ready')"]
