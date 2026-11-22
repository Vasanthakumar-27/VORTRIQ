"""
Project Challenges Routes — multi-file mini-project debugging challenges.
"""

import json
from typing import Annotated, List, Optional
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.api.deps import get_current_active_user
from app.database import get_db
from app.models.user import User
from app.models.project import ProjectChallenge, ProjectSubmission
from app.schemas.project import (
    ProjectChallengeList, ProjectChallengeDetail,
    ProjectSubmitRequest, ProjectSubmitResponse,
)
from app.services.project_executor import execute_project


router = APIRouter(prefix="/projects", tags=["Project Challenges"])


def _to_list_schema(challenge: ProjectChallenge) -> ProjectChallengeList:
    """Convert ORM object to list schema, extracting file names."""
    try:
        files = json.loads(challenge.project_files or "{}")
        file_names = list(files.keys())
    except Exception:
        file_names = []

    data = ProjectChallengeList(
        id=challenge.id,
        title=challenge.title,
        description=challenge.description,
        difficulty=challenge.difficulty.value if hasattr(challenge.difficulty, "value") else str(challenge.difficulty),
        entry_file=challenge.entry_file,
        language=challenge.language,
        time_limit=challenge.time_limit,
        order_index=challenge.order_index,
        skill_tags=challenge.skill_tags,
        is_active=challenge.is_active,
        created_at=challenge.created_at,
        file_names=file_names,
    )
    return data


@router.get("", response_model=List[ProjectChallengeList])
def list_project_challenges(
    current_user: Annotated[User, Depends(get_current_active_user)],
    db: Annotated[Session, Depends(get_db)],
    difficulty: Optional[str] = None,
    language: Optional[str] = None,
):
    """List all active project challenges (file names only, no code).
    
    Query parameters:
    - difficulty: Filter by difficulty level (beginner, intermediate, advanced)
    - language: Filter by programming language (python, javascript, java, cpp)
    """
    q = db.query(ProjectChallenge).filter(ProjectChallenge.is_active == True)
    if difficulty:
        q = q.filter(ProjectChallenge.difficulty == difficulty)
    if language:
        q = q.filter(ProjectChallenge.language == language)
    challenges = q.order_by(ProjectChallenge.order_index).all()
    return [_to_list_schema(c) for c in challenges]


@router.get("/{challenge_id}", response_model=ProjectChallengeDetail)
def get_project_challenge(
    challenge_id: int,
    current_user: Annotated[User, Depends(get_current_active_user)],
    db: Annotated[Session, Depends(get_db)],
):
    """Load a full project challenge including all file code."""
    challenge = db.query(ProjectChallenge).filter(
        ProjectChallenge.id == challenge_id,
        ProjectChallenge.is_active == True,
    ).first()
    if not challenge:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Challenge not found")

    try:
        files = json.loads(challenge.project_files or "{}")
        file_names = list(files.keys())
    except Exception:
        file_names = []

    return ProjectChallengeDetail(
        id=challenge.id,
        title=challenge.title,
        description=challenge.description,
        difficulty=challenge.difficulty.value if hasattr(challenge.difficulty, "value") else str(challenge.difficulty),
        project_files=challenge.project_files,
        entry_file=challenge.entry_file,
        expected_output=challenge.expected_output,
        explanation=challenge.explanation,
        hint=challenge.hint,
        bug_hints=challenge.bug_hints,
        skill_tags=challenge.skill_tags,
        language=challenge.language,
        time_limit=challenge.time_limit,
        order_index=challenge.order_index,
        is_active=challenge.is_active,
        created_at=challenge.created_at,
        file_names=file_names,
    )


@router.post("/{challenge_id}/submit", response_model=ProjectSubmitResponse)
def submit_project_challenge(
    challenge_id: int,
    body: ProjectSubmitRequest,
    current_user: Annotated[User, Depends(get_current_active_user)],
    db: Annotated[Session, Depends(get_db)],
):
    """
    Execute a user's submitted project files and compare with expected output.
    Writes files to a temp directory, runs the entry file, returns results.
    """
    challenge = db.query(ProjectChallenge).filter(
        ProjectChallenge.id == challenge_id,
        ProjectChallenge.is_active == True,
    ).first()
    if not challenge:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Challenge not found")

    # Execute the project
    result = execute_project(
        project_files=body.submitted_files,
        entry_file=challenge.entry_file,
        language=challenge.language,
    )

    actual_output = (result.get("output") or "").strip()
    expected_output = (challenge.expected_output or "").strip()
    passed = actual_output == expected_output and result.get("status") == "success"

    # Simple score: 100 if passed, partial for partial output
    score: float | None = None
    if passed:
        score = 100.0
        if body.time_taken and challenge.time_limit:
            # Time-pressure bonus: up to 20 extra points for solving quickly
            ratio = max(0.0, 1.0 - body.time_taken / challenge.time_limit)
            score = round(100.0 + ratio * 20, 1)

    # Persist submission
    submission = ProjectSubmission(
        user_id=current_user.id,
        challenge_id=challenge_id,
        submitted_files=json.dumps(body.submitted_files),
        actual_output=actual_output,
        is_correct=passed,
        execution_time=result.get("execution_time", 0.0),
        score=score,
        time_taken=body.time_taken,
        error_output=result.get("error") or None,
    )
    db.add(submission)
    db.commit()

    return ProjectSubmitResponse(
        passed=passed,
        actual_output=actual_output,
        expected_output=expected_output,
        execution_time=result.get("execution_time", 0.0),
        error_output=result.get("error") or None,
        score=score,
        explanation=challenge.explanation if passed else None,
        status=result.get("status", "error"),
    )


@router.post("/{challenge_id}/run", response_model=ProjectSubmitResponse)
def run_project_challenge(
    challenge_id: int,
    body: ProjectSubmitRequest,
    current_user: Annotated[User, Depends(get_current_active_user)],
    db: Annotated[Session, Depends(get_db)],
):
    """
    Run (without recording) a project submission — for the 'Run' button in the IDE.
    Returns output but does NOT save a submission record.
    """
    challenge = db.query(ProjectChallenge).filter(
        ProjectChallenge.id == challenge_id,
        ProjectChallenge.is_active == True,
    ).first()
    if not challenge:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Challenge not found")

    result = execute_project(
        project_files=body.submitted_files,
        entry_file=challenge.entry_file,
        language=challenge.language,
    )

    actual_output = (result.get("output") or "").strip()
    expected_output = (challenge.expected_output or "").strip()
    passed = actual_output == expected_output and result.get("status") == "success"

    return ProjectSubmitResponse(
        passed=passed,
        actual_output=actual_output,
        expected_output=expected_output,
        execution_time=result.get("execution_time", 0.0),
        error_output=result.get("error") or None,
        score=None,
        explanation=None,
        status=result.get("status", "error"),
    )
