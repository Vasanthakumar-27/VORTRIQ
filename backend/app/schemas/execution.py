"""
Code Execution Schemas - Pydantic models for code execution requests/responses
"""

from pydantic import BaseModel, Field
from typing import Optional


class CodeExecutionRequest(BaseModel):
    """Request schema for code execution endpoint"""
    
    code: str = Field(
        ...,
        min_length=1,
        max_length=50000,
        description="Python code to execute"
    )
    language: str = Field(
        default="python",
        description="Programming language (currently only 'python' supported)"
    )


class CodeExecutionResponse(BaseModel):
    """Response schema for code execution endpoint"""
    
    output: str = Field(
        default="",
        description="Standard output from code execution"
    )
    error: str = Field(
        default="",
        description="Standard error or error message from code execution"
    )
    execution_time: float = Field(
        ...,
        ge=0,
        description="Time taken to execute code in seconds"
    )
    status: str = Field(
        ...,
        description="Execution status: success, error, timeout, or sandbox_error"
    )
    
    # ✅ NEW: Truncation tracking fields
    was_truncated: bool = Field(
        default=False,
        description="Whether output was truncated to max_output limit"
    )
    truncation_warning: Optional[str] = Field(
        default=None,
        description="Warning message if output was truncated (includes actual size)"
    )
    original_output_size: Optional[int] = Field(
        default=None,
        description="Actual output size in characters before truncation"
    )
    
    class Config:
        json_schema_extra = {
            "example": {
                "output": "Hello, VORTRIQ!\\n",
                "error": "",
                "execution_time": 0.015,
                "status": "success",
                "was_truncated": False,
                "truncation_warning": None,
                "original_output_size": None
            }
        }
