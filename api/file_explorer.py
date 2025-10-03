#!/usr/bin/env python3
"""
File explorer API endpoints
"""

from fastapi import APIRouter, HTTPException, UploadFile, File, Form
from fastapi.responses import FileResponse
from typing import Dict, List, Any, Optional
import os
import shutil
import pathlib
import mimetypes
import stat
from datetime import datetime
import aiofiles

# Import security validators
try:
    from security.validators import (
        validate_path, validate_filename, validate_file_upload, 
        sanitize_search_query, is_safe_mime_type
    )
except ImportError:
    # Fallback to basic validation if security module not available
    def validate_path(path, allow_parent=False):
        return pathlib.Path(path).resolve()
    
    def validate_filename(filename):
        return filename
    
    def validate_file_upload(file):
        pass
    
    def sanitize_search_query(query):
        return query
    
    def is_safe_mime_type(mime_type):
        return True

router = APIRouter()

def calculate_folder_size(folder_path: pathlib.Path, max_depth: int = 3, current_depth: int = 0) -> int:
    """Calculate the total size of all files in a folder recursively with depth limit"""
    total_size = 0
    
    # Limit recursion depth to prevent performance issues and infinite loops
    if current_depth >= max_depth:
        return 0
    
    try:
        for item in folder_path.iterdir():
            try:
                if item.is_file():
                    total_size += item.stat().st_size
                elif item.is_dir() and current_depth < max_depth:
                    # Recursively calculate subfolder sizes with depth limit
                    total_size += calculate_folder_size(item, max_depth, current_depth + 1)
            except (PermissionError, OSError, FileNotFoundError):
                # Skip files/folders we can't access
                continue
    except (PermissionError, OSError, FileNotFoundError):
        # Skip folders we can't access
        pass
    
    return total_size

def get_file_info(file_path: str, calculate_dir_size: bool = True) -> Dict[str, Any]:
    """Get detailed information about a file or directory"""
    try:
        # Validate path first
        path = validate_path(file_path, allow_parent=True)
        stat_info = path.stat()
        
        # For directories, calculate total size if requested
        if path.is_dir() and calculate_dir_size:
            total_size = calculate_folder_size(path)
        else:
            total_size = stat_info.st_size
        
        return {
            "name": path.name,
            "path": str(path.absolute()),
            "is_directory": path.is_dir(),
            "is_file": path.is_file(),
            "size": total_size,
            "modified": datetime.fromtimestamp(stat_info.st_mtime).isoformat(),
            "created": datetime.fromtimestamp(stat_info.st_ctime).isoformat(),
            "permissions": stat.filemode(stat_info.st_mode),
            "mime_type": mimetypes.guess_type(str(path))[0] if path.is_file() else None
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error getting file info: {str(e)}")

@router.get("/browse")
async def browse_directory(path: str = None, calculate_sizes: bool = True) -> Dict[str, Any]:
    """Browse files and directories"""
    try:
        # Use a safe default path if none provided
        if path is None:
            path = os.path.expanduser("~")  # User's home directory
        
        # Validate and resolve path
        target_path = validate_path(path, allow_parent=True)
        
        if not target_path.exists():
            raise HTTPException(status_code=404, detail="Path does not exist")
            
        if not target_path.is_dir():
            raise HTTPException(status_code=400, detail="Path is not a directory")
            
        items = []
        for item in target_path.iterdir():
            try:
                items.append(get_file_info(str(item), calculate_dir_size=calculate_sizes))
            except (PermissionError, HTTPException):
                # Skip items we can't access or that fail validation
                continue
                
        # Sort: directories first, then files, both alphabetically
        items.sort(key=lambda x: (not x['is_directory'], x['name'].lower()))
        
        return {
            "current_path": str(target_path),
            "parent_path": str(target_path.parent) if target_path.parent != target_path else None,
            "items": items,
            "total_items": len(items),
            "sizes_calculated": calculate_sizes
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error browsing directory: {str(e)}")

@router.get("/search")
async def search_files(
    query: str,
    path: str = ".",
    recursive: bool = True,
    case_sensitive: bool = False
) -> Dict[str, Any]:
    """Search for files and directories"""
    try:
        # Sanitize search query
        safe_query = sanitize_search_query(query)
        if not safe_query:
            raise HTTPException(status_code=400, detail="Invalid search query")
        
        # Validate search path
        search_path = validate_path(path, allow_parent=True)
        
        if not search_path.exists():
            raise HTTPException(status_code=404, detail="Search path does not exist")
            
        results = []
        search_query = safe_query if case_sensitive else safe_query.lower()
        
        def search_in_directory(directory, depth=0):
            # Limit recursion depth to prevent abuse
            if depth > 10:
                return
                
            try:
                for item in directory.iterdir():
                    try:
                        item_name = item.name if case_sensitive else item.name.lower()
                        
                        if search_query in item_name:
                            results.append(get_file_info(str(item)))
                            
                        if recursive and item.is_dir() and depth < 10:
                            search_in_directory(item, depth + 1)
                    except (PermissionError, HTTPException):
                        continue
            except (PermissionError, OSError):
                pass
                
        search_in_directory(search_path)
        
        # Limit results to prevent memory issues
        max_results = 1000
        if len(results) > max_results:
            results = results[:max_results]
        
        return {
            "query": safe_query,
            "search_path": str(search_path),
            "recursive": recursive,
            "case_sensitive": case_sensitive,
            "results": results,
            "total_found": len(results),
            "truncated": len(results) == max_results
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error searching files: {str(e)}")

@router.get("/info")
async def get_file_details(path: str) -> Dict[str, Any]:
    """Get detailed information about a specific file or directory"""
    try:
        return get_file_info(path)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error getting file details: {str(e)}")

@router.get("/download")
async def download_file(path: str):
    """Download a file"""
    try:
        file_path = pathlib.Path(path).resolve()
        
        if not file_path.exists():
            raise HTTPException(status_code=404, detail="File not found")
            
        if not file_path.is_file():
            raise HTTPException(status_code=400, detail="Path is not a file")
            
        return FileResponse(
            path=str(file_path),
            filename=file_path.name,
            media_type='application/octet-stream'
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error downloading file: {str(e)}")

@router.post("/upload")
async def upload_file(
    path: str = Form(...),
    file: UploadFile = File(...)
) -> Dict[str, Any]:
    """Upload a file to the specified directory"""
    try:
        # Validate file upload
        validate_file_upload(file)
        
        # Validate target directory
        target_dir = validate_path(path, allow_parent=True)
        
        if not target_dir.exists():
            raise HTTPException(status_code=404, detail="Target directory does not exist")
            
        if not target_dir.is_dir():
            raise HTTPException(status_code=400, detail="Target path is not a directory")
        
        # Validate filename
        safe_filename = validate_filename(file.filename)
        file_path = target_dir / safe_filename
        
        # Check if file already exists
        if file_path.exists():
            raise HTTPException(status_code=409, detail="File already exists")
        
        # Read and validate file content size
        content = await file.read()
        if len(content) > 50 * 1024 * 1024:  # 50MB limit
            raise HTTPException(status_code=413, detail="File too large")
        
        # Write file
        async with aiofiles.open(file_path, 'wb') as f:
            await f.write(content)
            
        return {
            "message": "File uploaded successfully",
            "file_info": get_file_info(str(file_path))
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error uploading file: {str(e)}")

@router.post("/create_directory")
async def create_directory(path: str, name: str) -> Dict[str, Any]:
    """Create a new directory"""
    try:
        parent_dir = pathlib.Path(path).resolve()
        
        if not parent_dir.exists():
            raise HTTPException(status_code=404, detail="Parent directory does not exist")
            
        if not parent_dir.is_dir():
            raise HTTPException(status_code=400, detail="Parent path is not a directory")
            
        new_dir = parent_dir / name
        
        if new_dir.exists():
            raise HTTPException(status_code=400, detail="Directory already exists")
            
        new_dir.mkdir()
        
        return {
            "message": "Directory created successfully",
            "directory_info": get_file_info(str(new_dir))
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error creating directory: {str(e)}")

@router.post("/create_file")
async def create_file(path: str, name: str, content: str = "") -> Dict[str, Any]:
    """Create a new file"""
    try:
        parent_dir = pathlib.Path(path).resolve()
        
        if not parent_dir.exists():
            raise HTTPException(status_code=404, detail="Parent directory does not exist")
            
        if not parent_dir.is_dir():
            raise HTTPException(status_code=400, detail="Parent path is not a directory")
            
        new_file = parent_dir / name
        
        if new_file.exists():
            raise HTTPException(status_code=400, detail="File already exists")
            
        async with aiofiles.open(new_file, 'w', encoding='utf-8') as f:
            await f.write(content)
            
        return {
            "message": "File created successfully",
            "file_info": get_file_info(str(new_file))
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error creating file: {str(e)}")

@router.put("/rename")
async def rename_item(old_path: str, new_name: str) -> Dict[str, Any]:
    """Rename a file or directory"""
    try:
        old_item = pathlib.Path(old_path).resolve()
        
        if not old_item.exists():
            raise HTTPException(status_code=404, detail="Item does not exist")
            
        new_item = old_item.parent / new_name
        
        if new_item.exists():
            raise HTTPException(status_code=400, detail="An item with the new name already exists")
            
        old_item.rename(new_item)
        
        return {
            "message": "Item renamed successfully",
            "old_path": str(old_item),
            "new_path": str(new_item),
            "item_info": get_file_info(str(new_item))
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error renaming item: {str(e)}")

@router.delete("/delete")
async def delete_item(path: str, force: bool = False) -> Dict[str, Any]:
    """Delete a file or directory"""
    try:
        item = pathlib.Path(path).resolve()
        
        if not item.exists():
            raise HTTPException(status_code=404, detail="Item does not exist")
            
        if item.is_dir():
            if force:
                shutil.rmtree(item)
            else:
                try:
                    item.rmdir()  # Only works if directory is empty
                except OSError:
                    raise HTTPException(
                        status_code=400, 
                        detail="Directory is not empty. Use force=true to delete recursively"
                    )
        else:
            item.unlink()
            
        return {
            "message": "Item deleted successfully",
            "deleted_path": str(item)
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error deleting item: {str(e)}")

@router.get("/read")
async def read_file(path: str, encoding: str = "utf-8") -> Dict[str, Any]:
    """Read the contents of a text file"""
    try:
        file_path = pathlib.Path(path).resolve()
        
        if not file_path.exists():
            raise HTTPException(status_code=404, detail="File does not exist")
            
        if not file_path.is_file():
            raise HTTPException(status_code=400, detail="Path is not a file")
            
        # Check file size (limit to prevent memory issues)
        file_size = file_path.stat().st_size
        if file_size > 10 * 1024 * 1024:  # 10 MB limit
            raise HTTPException(status_code=400, detail="File too large to read")
            
        async with aiofiles.open(file_path, 'r', encoding=encoding) as f:
            content = await f.read()
            
        return {
            "path": str(file_path),
            "content": content,
            "size": file_size,
            "encoding": encoding
        }
    except UnicodeDecodeError:
        raise HTTPException(status_code=400, detail="File cannot be decoded as text")
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error reading file: {str(e)}")

@router.put("/write")
async def write_file(path: str, content: str, encoding: str = "utf-8") -> Dict[str, Any]:
    """Write content to a file"""
    try:
        file_path = pathlib.Path(path).resolve()
        
        # Create parent directories if they don't exist
        file_path.parent.mkdir(parents=True, exist_ok=True)
        
        async with aiofiles.open(file_path, 'w', encoding=encoding) as f:
            await f.write(content)
            
        return {
            "message": "File written successfully",
            "file_info": get_file_info(str(file_path))
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error writing file: {str(e)}")

@router.get("/drives")
async def get_drives() -> List[Dict[str, Any]]:
    """Get available drives (Windows) or mount points (Unix)"""
    try:
        drives = []
        
        if os.name == 'nt':  # Windows
            import string
            for letter in string.ascii_uppercase:
                drive = f"{letter}:\\"
                if os.path.exists(drive):
                    try:
                        usage = shutil.disk_usage(drive)
                        drives.append({
                            "name": drive,
                            "path": drive,
                            "total": usage.total,
                            "used": usage.used,
                            "free": usage.free,
                            "percent": round((usage.used / usage.total) * 100, 2)
                        })
                    except:
                        drives.append({
                            "name": drive,
                            "path": drive,
                            "accessible": False
                        })
        else:  # Unix-like
            with open('/proc/mounts', 'r') as f:
                for line in f:
                    parts = line.split()
                    if len(parts) >= 2:
                        mount_point = parts[1]
                        if mount_point.startswith('/'):
                            try:
                                usage = shutil.disk_usage(mount_point)
                                drives.append({
                                    "name": mount_point,
                                    "path": mount_point,
                                    "total": usage.total,
                                    "used": usage.used,
                                    "free": usage.free,
                                    "percent": round((usage.used / usage.total) * 100, 2)
                                })
                            except:
                                pass
                                
        return drives
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error getting drives: {str(e)}")