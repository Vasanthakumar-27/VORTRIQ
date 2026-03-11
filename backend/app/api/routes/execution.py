"""
Code Execution Routes - Endpoints for executing Python code
"""

from typing import Annotated
from fastapi import APIRouter, Depends, Request, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.schemas.execution import CodeExecutionRequest, CodeExecutionResponse
from app.services.code_executor import CodeExecutor
from app.api.deps import get_current_active_user
from app.models.user import User
from app.logging_config import execution_logger
from app.middleware.rate_limiter import limiter
from app.config import settings

router = APIRouter(prefix="/code", tags=["Code Execution"])


@router.post(
    "/execute",
    response_model=CodeExecutionResponse,
    status_code=status.HTTP_200_OK,
    summary="Execute Python Code",
    description="Execute Python code in a secure sandbox environment."
)
@limiter.limit(settings.RATE_LIMIT_EXECUTION)
async def execute_code(
    request: Request,
    body: CodeExecutionRequest,
    current_user: Annotated[User, Depends(get_current_active_user)],
    db: Annotated[Session, Depends(get_db)]
) -> CodeExecutionResponse:
    """
    Execute user-submitted Python code safely.

    Features:
    - Execution timeout (configured via EXECUTION_TIMEOUT env var)
    - Output capture (stdout + stderr)
    - Error handling and reporting
    - Docker container isolation (when available)

    Returns:
        - output: Standard output from code
        - error: Standard error or execution error message
        - execution_time: Time taken in seconds
        - status: success, error, timeout, or sandbox_error
    """
    execution_logger.info(
        "Code execution requested by user_id=%s language=%s code_len=%d",
        current_user.id, body.language, len(body.code)
    )

    # Execute code
    result = CodeExecutor.execute(
        code=body.code,
        language=body.language
    )

    execution_logger.info(
        "Code execution completed user_id=%s status=%s time=%.3fs",
        current_user.id, result["status"], result["execution_time"]
    )

    # Return response
    return CodeExecutionResponse(**result)
