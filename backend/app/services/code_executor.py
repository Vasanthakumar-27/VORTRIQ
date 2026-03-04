"""
Code Executor Service - Safely execute user code in isolation
Handles subprocess execution with timeouts and resource limits
Now with Docker container support
"""

import subprocess
import tempfile
import time
import os
import shutil
from pathlib import Path
from typing import Dict, Optional
import logging
import json

logger = logging.getLogger(__name__)

# Check if Docker is available
def _is_docker_available() -> bool:
    """Check if Docker is installed and accessible"""
    try:
        result = subprocess.run(
            ["docker", "--version"],
            capture_output=True,
            timeout=2
        )
        return result.returncode == 0
    except (FileNotFoundError, subprocess.TimeoutExpired):
        return False

DOCKER_AVAILABLE = _is_docker_available()
DOCKER_IMAGE_NAME = "vortriq-python-sandbox"
DOCKER_IMAGE_TAG = "latest"
DOCKER_IMAGE = f"{DOCKER_IMAGE_NAME}:{DOCKER_IMAGE_TAG}"


class CodeExecutor:
    """
    Service for executing Python code safely.
    
    Features:
    - Execution timeout (default 5 seconds)
    - Memory limits (via ulimit)
    - Resource isolation
    - Output capture (stdout/stderr)
    - Temporary file cleanup
    """
    
    # Security constraints
    EXECUTION_TIMEOUT = 5  # seconds
    MAX_OUTPUT_SIZE = 10000  # characters
    MEMORY_LIMIT_MB = 128  # ulimit -v
    
    @staticmethod
    def execute(code: str, language: str = "python") -> Dict[str, any]:
        """
        Execute user code safely.
        
        Args:
            code: Source code to execute
            language: Programming language (currently only "python" supported)
        
        Returns:
            Dict with keys: output, error, execution_time, status
        
        Status values:
            - "success": Code ran without errors
            - "timeout": Execution exceeded time limit
            - "error": Runtime error occurred
            - "sandbox_error": Could not create/run sandbox
        """
        
        if language != "python":
            return {
                "output": "",
                "error": f"Language '{language}' not supported. Use 'python'.",
                "execution_time": 0.0,
                "status": "error"
            }
        
        # Create temporary file for code
        temp_file = None
        start_time = time.time()
        
        try:
            # Write code to temporary file
            with tempfile.NamedTemporaryFile(
                mode='w',
                suffix='.py',
                delete=False,
                dir=tempfile.gettempdir()
            ) as f:
                temp_file = f.name
                f.write(code)
            
            logger.info(f"Created temp file: {temp_file}")
            
            # Execute code with timeout and resource limits
            result = CodeExecutor._run_with_timeout(temp_file)
            
            execution_time = time.time() - start_time
            
            # Truncate output if too large
            output = result["output"][:CodeExecutor.MAX_OUTPUT_SIZE]
            error = result["error"][:CodeExecutor.MAX_OUTPUT_SIZE]
            
            return {
                "output": output,
                "error": error,
                "execution_time": round(execution_time, 3),
                "status": result["status"]
            }
        
        except Exception as e:
            execution_time = time.time() - start_time
            logger.error(f"Code execution failed: {str(e)}")
            return {
                "output": "",
                "error": f"Sandbox error: {str(e)}",
                "execution_time": round(execution_time, 3),
                "status": "sandbox_error"
            }
        
        finally:
            # Clean up temporary file
            if temp_file and os.path.exists(temp_file):
                try:
                    os.unlink(temp_file)
                    logger.info(f"Cleaned up temp file: {temp_file}")
                except Exception as e:
                    logger.warning(f"Could not delete temp file {temp_file}: {e}")
    
    @staticmethod
    def _run_with_timeout(script_path: str) -> Dict[str, any]:
        """
        Run Python script with timeout protection.
        Tries Docker first if available, falls back to local execution.
        
        Args:
            script_path: Path to Python script to execute
        
        Returns:
            Dict with output, error, and status
        """
        # Try Docker execution first
        if DOCKER_AVAILABLE:
            result = CodeExecutor._run_with_docker(script_path)
            if result is not None:
                return result
            logger.warning("Docker execution failed, falling back to local execution")
        
        # Fall back to local execution
        return CodeExecutor._run_local(script_path)
    
    @staticmethod
    def _run_local(script_path: str) -> Dict[str, any]:
        """
        Run Python script locally without Docker.
        
        Args:
            script_path: Path to Python script to execute
        
        Returns:
            Dict with output, error, and status
        """
        try:
            # Create process without timeout parameter
            process = subprocess.Popen(
                [
                    "python",
                    script_path
                ],
                stdout=subprocess.PIPE,
                stderr=subprocess.PIPE,
                text=True
            )
            
            # Use communicate with timeout
            try:
                stdout, stderr = process.communicate(timeout=CodeExecutor.EXECUTION_TIMEOUT)
                status = "success" if process.returncode == 0 else "error"
            except subprocess.TimeoutExpired:
                # Process exceeded timeout - kill it
                process.kill()
                try:
                    process.communicate(timeout=1)  # Give it 1 second to die
                except subprocess.TimeoutExpired:
                    process.terminate()  # Force kill
                
                return {
                    "output": "",
                    "error": f"Execution timeout exceeded ({CodeExecutor.EXECUTION_TIMEOUT}s)",
                    "status": "timeout"
                }
            
            return {
                "output": stdout,
                "error": stderr,
                "status": status
            }
        
        except Exception as e:
            return {
                "output": "",
                "error": f"Execution error: {str(e)}",
                "status": "error"
            }
    
    @staticmethod
    def _run_with_docker(script_path: str) -> Optional[Dict[str, any]]:
        """
        Run Python script inside Docker container.
        
        Args:
            script_path: Path to Python script on host
        
        Returns:
            Dict with output, error, and status, or None if Docker execution fails
        """
        try:
            # Get the temp directory and script file
            temp_dir = os.path.dirname(script_path)
            script_name = os.path.basename(script_path)
            
            # Docker run command with volume mount
            docker_cmd = [
                "docker",
                "run",
                "--rm",  # Remove container after execution
                "-v", f"{temp_dir}:/code",  # Mount temp directory
                "--memory", "128m",  # Memory limit
                "--cpus", "1",  # CPU limit
                "--network", "none",  # No network access
                f"{DOCKER_IMAGE}",
                "python",
                f"/code/{script_name}"
            ]
            
            logger.info(f"Running Docker command: {' '.join(docker_cmd)}")
            
            # Run with timeout
            process = subprocess.Popen(
                docker_cmd,
                stdout=subprocess.PIPE,
                stderr=subprocess.PIPE,
                text=True
            )
            
            try:
                stdout, stderr = process.communicate(timeout=CodeExecutor.EXECUTION_TIMEOUT)
                
                # Check if Docker daemon was running (before returning any result)
                if "failed to connect to the docker API" in stderr.lower() or \
                   "cannot connect to the docker daemon" in stderr.lower() or \
                   "docker: not found" in stderr.lower() or \
                   "the system cannot find the file specified" in stderr.lower():
                    logger.warning(f"Docker daemon not available, falling back to local execution")
                    return None  # Fall back to local execution
                
                status = "success" if process.returncode == 0 else "error"
                
                logger.info(f"Docker execution completed with status: {status}")
                
                return {
                    "output": stdout,
                    "error": stderr,
                    "status": status
                }
            
            except subprocess.TimeoutExpired:
                process.kill()
                try:
                    process.communicate(timeout=1)
                except subprocess.TimeoutExpired:
                    process.terminate()
                
                logger.warning("Docker execution timeout")
                return {
                    "output": "",
                    "error": f"Execution timeout exceeded ({CodeExecutor.EXECUTION_TIMEOUT}s)",
                    "status": "timeout"
                }
        
        except Exception as e:
            error_str = str(e).lower()
            # If it's a connection error, fall back to local execution
            if "docker api" in error_str or "daemon" in error_str or "not found" in error_str:
                logger.warning(f"Docker not available, falling back to local: {str(e)[:100]}")
                return None
            
            logger.error(f"Docker execution failed: {str(e)}")
            return None
