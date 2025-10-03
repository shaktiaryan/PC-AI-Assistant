#!/usr/bin/env python3
"""
System Dashboard - A web-based system monitoring and file management tool
"""

from fastapi import FastAPI, Request, HTTPException
from fastapi.staticfiles import StaticFiles
from fastapi.templating import Jinja2Templates
from fastapi.responses import HTMLResponse
from fastapi.middleware.cors import CORSMiddleware
import uvicorn
from pathlib import Path
import os

# Get the directory of this script
BASE_DIR = Path(__file__).parent

# Import API routers
from api.system_monitor import router as system_router
from api.file_explorer import router as file_router
from api.local_calendar import router as calendar_router
from api.ollama_chat import router as ollama_router

# Create FastAPI app
app = FastAPI(
    title="System Dashboard",
    description="Web-based system monitoring and file management dashboard",
    version="1.0.0"
)

# Add CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://localhost:5174", 
        "http://localhost:5175",
        "http://localhost:5176",
        "http://localhost:5177",
        "http://127.0.0.1:5173",
        "http://127.0.0.1:5174",
        "http://127.0.0.1:5175",
        "http://127.0.0.1:5176",
        "http://127.0.0.1:5177"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Mount static files
app.mount("/static", StaticFiles(directory=str(BASE_DIR / "static")), name="static")

# Templates
templates = Jinja2Templates(directory=str(BASE_DIR / "templates"))

# Include API routers
app.include_router(system_router, prefix="/api/system", tags=["system"])
app.include_router(file_router, prefix="/api/files", tags=["files"])
app.include_router(calendar_router, prefix="/api/calendar", tags=["calendar"])
app.include_router(ollama_router, prefix="/api/ollama", tags=["ollama"])

@app.get("/", response_class=HTMLResponse)
async def dashboard(request: Request):
    """Main dashboard page"""
    import time
    timestamp = str(int(time.time()))
    return templates.TemplateResponse("dashboard.html", {"request": request, "timestamp": timestamp})

@app.get("/debug", response_class=HTMLResponse)
async def debug_page(request: Request):
    """Debug page for browser compatibility testing"""
    return templates.TemplateResponse("debug.html", {"request": request})

@app.get("/health")
async def health_check():
    """Health check endpoint"""
    return {"status": "healthy", "message": "System Dashboard is running"}

if __name__ == "__main__":
    uvicorn.run(
        "main:app",
        host="127.0.0.1",
        port=8000,
        reload=True,
        log_level="info"
    )