#!/usr/bin/env python3
"""
Security utilities for the System Dashboard
"""

import os
from pathlib import Path
from typing import Set, Optional
from fastapi import HTTPException, UploadFile
import mimetypes

# Configuration
MAX_FILE_SIZE = 50 * 1024 * 1024  # 50MB
ALLOWED_EXTENSIONS = {
    '.txt', '.py', '.json', '.csv', '.md', '.log', '.xml', '.yaml', '.yml',
    '.js', '.css', '.html', '.htm', '.sql', '.sh', '.bat', '.ps1'
}

DANGEROUS_PATHS = {
    '/etc/passwd', '/etc/shadow', '/etc/hosts', 'C:\\Windows\\System32',
    '/proc', '/sys', '/dev', 'C:\\Program Files', 'C:\\Windows'
}

def validate_path(path: str, base_path: Optional[str] = None, allow_parent: bool = False) -> Path:
    """
    Validate and sanitize file paths to prevent path traversal attacks.
    
    Args:
        path: The path to validate
        base_path: Optional base path to restrict access to
        allow_parent: Whether to allow access to parent directories
        
    Returns:
        Validated Path object
        
    Raises:
        HTTPException: If path is invalid or potentially dangerous
    """
    try:
        # Convert to Path object and resolve
        resolved_path = Path(path).resolve()
        
        # Check for dangerous system paths
        path_str = str(resolved_path).lower()
        for dangerous in DANGEROUS_PATHS:
            if dangerous.lower() in path_str:
                raise HTTPException(
                    status_code=403, 
                    detail=f"Access to system path '{dangerous}' is forbidden"
                )
        
        # If base_path is provided, ensure the path is within it
        if base_path and not allow_parent:
            base = Path(base_path).resolve()
            try:
                resolved_path.relative_to(base)
            except ValueError:
                raise HTTPException(
                    status_code=403,
                    detail="Access outside base directory is forbidden"
                )
        
        return resolved_path
        
    except (OSError, ValueError) as e:
        raise HTTPException(
            status_code=400,
            detail=f"Invalid path: {str(e)}"
        )

def validate_filename(filename: str) -> str:
    """
    Validate filename to prevent malicious names.
    
    Args:
        filename: The filename to validate
        
    Returns:
        Validated filename
        
    Raises:
        HTTPException: If filename is invalid
    """
    if not filename or filename.strip() == '':
        raise HTTPException(status_code=400, detail="Filename cannot be empty")
    
    # Check for dangerous characters
    dangerous_chars = ['<', '>', ':', '"', '|', '?', '*', '\0']
    if any(char in filename for char in dangerous_chars):
        raise HTTPException(
            status_code=400,
            detail="Filename contains invalid characters"
        )
    
    # Check for reserved names (Windows)
    reserved_names = {
        'CON', 'PRN', 'AUX', 'NUL',
        'COM1', 'COM2', 'COM3', 'COM4', 'COM5', 'COM6', 'COM7', 'COM8', 'COM9',
        'LPT1', 'LPT2', 'LPT3', 'LPT4', 'LPT5', 'LPT6', 'LPT7', 'LPT8', 'LPT9'
    }
    
    name_without_ext = Path(filename).stem.upper()
    if name_without_ext in reserved_names:
        raise HTTPException(
            status_code=400,
            detail=f"'{filename}' is a reserved filename"
        )
    
    # Check path traversal attempts in filename
    if '..' in filename or '/' in filename or '\\' in filename:
        raise HTTPException(
            status_code=400,
            detail="Filename cannot contain path separators or parent directory references"
        )
    
    return filename

def validate_file_upload(file: UploadFile) -> None:
    """
    Validate uploaded file for security.
    
    Args:
        file: The uploaded file to validate
        
    Raises:
        HTTPException: If file is invalid or potentially dangerous
    """
    # Validate filename
    if not file.filename:
        raise HTTPException(status_code=400, detail="No filename provided")
    
    validate_filename(file.filename)
    
    # Check file extension
    file_ext = Path(file.filename).suffix.lower()
    if file_ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=400,
            detail=f"File type '{file_ext}' not allowed. Allowed types: {', '.join(sorted(ALLOWED_EXTENSIONS))}"
        )
    
    # Check file size if available
    if hasattr(file, 'size') and file.size and file.size > MAX_FILE_SIZE:
        raise HTTPException(
            status_code=413,
            detail=f"File too large. Maximum size: {MAX_FILE_SIZE // (1024*1024)}MB"
        )

def sanitize_search_query(query: str) -> str:
    """
    Sanitize search query to prevent injection attacks.
    
    Args:
        query: The search query to sanitize
        
    Returns:
        Sanitized query string
    """
    if not query:
        return ""
    
    # Remove potentially dangerous characters
    dangerous_chars = ['<', '>', '"', "'", '&', '|', ';', '`', '$', '(', ')']
    sanitized = query
    for char in dangerous_chars:
        sanitized = sanitized.replace(char, '')
    
    # Limit length
    return sanitized[:255]

def is_safe_mime_type(mime_type: str) -> bool:
    """
    Check if a MIME type is safe for processing.
    
    Args:
        mime_type: The MIME type to check
        
    Returns:
        True if safe, False otherwise
    """
    safe_types = {
        'text/plain', 'text/csv', 'text/markdown', 'text/html', 'text/css',
        'application/json', 'application/xml', 'application/yaml',
        'application/javascript', 'text/javascript'
    }
    
    return mime_type in safe_types or mime_type.startswith('text/')

def get_safe_temp_path() -> Path:
    """
    Get a safe temporary directory path.
    
    Returns:
        Path to safe temp directory
    """
    import tempfile
    temp_dir = Path(tempfile.gettempdir()) / "dashboard_temp"
    temp_dir.mkdir(exist_ok=True)
    return temp_dir