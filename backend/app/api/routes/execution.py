"""
Code Execution Routes - Endpoints for executing Python code
"""

from typing import Annotated
from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.schemas.execution import CodeExecutionRequest, CodeExecutionResponse
from app.services.code_executor import CodeExecutor
from app.api.deps import get_current_active_user
from app.models.user import User

router = APIRouter(prefix="/code", tags=["Code Execution"])


@router.post(
    "/execute",
    response_model=CodeExecutionResponse,
    status_code=status.HTTP_200_OK,
    summary="Execute Python Code",
    description="Execute Python code in a secure sandbox environment."
)
async def execute_code(
    request: CodeExecutionRequest,
    current_user: Annotated[User, Depends(get_current_active_user)],
    db: Annotated[Session, Depends(get_db)]
) -> CodeExecutionResponse:
    """
    Execute user-submitted Python code safely.
    
    Features:
    - 5-second execution timeout
    - Output capture (stdout + stderr)
    - Error handling and reporting
    - Resource isolation
    
    Returns:
        - output: Standard output from code
        - error: Standard error or execution error message
        - execution_time: Time taken in seconds
        - status: success, error, timeout, or sandbox_error
    """
    
    # Execute code
    result = CodeExecutor.execute(
        code=request.code,
        language=request.language
    )
    
    # Return response
    return CodeExecutionResponse(**result)
