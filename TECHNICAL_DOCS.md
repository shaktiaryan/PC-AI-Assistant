# PC AI Assistant Dashboard - Technical Documentation

## Table of Contents
1. [Architecture Overview](#architecture-overview)
2. [Technology Stack](#technology-stack)
3. [Project Structure](#project-structure)
4. [API Documentation](#api-documentation)
5. [Frontend Architecture](#frontend-architecture)
6. [Backend Services](#backend-services)
7. [Database Schema](#database-schema)
8. [Security Implementation](#security-implementation)
9. [Development Setup](#development-setup)
10. [Testing](#testing)
11. [Deployment](#deployment)
12. [Performance Considerations](#performance-considerations)
13. [Contributing Guidelines](#contributing-guidelines)
14. [Troubleshooting](#troubleshooting)

## Architecture Overview

### System Architecture
```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Web Browser   │───▶│   FastAPI App   │───▶│  System APIs    │
│   (Frontend)    │    │   (Backend)     │    │  (OS/Hardware)  │
└─────────────────┘    └─────────────────┘    └─────────────────┘
         │                       │                       │
         │              ┌─────────────────┐              │
         └─────────────▶│  Static Files   │              │
                        │ (JS/CSS/HTML)   │              │
                        └─────────────────┘              │
                                 │                       │
                        ┌─────────────────┐    ┌─────────────────┐
                        │ Local JSON Data │    │ Ollama Service  │
                        │  (Calendar)     │    │  (AI Assistant) │
                        └─────────────────┘    └─────────────────┘
```

### Design Patterns
- **MVC Architecture**: Model-View-Controller separation
- **RESTful API**: Standard HTTP methods and status codes
- **Single Page Application**: Dynamic content loading
- **Modular Design**: Loosely coupled components
- **Event-Driven**: Real-time updates and interactions

## Technology Stack

### Backend
- **Python 3.8+**: Core programming language
- **FastAPI**: Modern web framework for APIs
- **Uvicorn**: ASGI server for FastAPI
- **Psutil**: System and process utilities
- **Jinja2**: Template engine for HTML rendering
- **Requests**: HTTP client for external APIs

### Frontend
- **HTML5**: Semantic markup structure
- **CSS3**: Modern styling with Grid and Flexbox
- **JavaScript ES6+**: Dynamic functionality
- **Chart.js**: Interactive charts and graphs
- **Font Awesome**: Icon library

### Development Tools
- **pytest**: Testing framework
- **Black**: Code formatting
- **Flake8**: Code linting
- **Coverage**: Test coverage analysis

### Optional Integrations
- **Ollama**: Local LLM inference server
- **System APIs**: OS-specific monitoring tools
- **Disk**: Storage usage across all drives/partitions
- **GPU**: Multi-GPU support with temperature and memory monitoring
- **Battery**: Level, charging status, time remaining
- **Network**: Interface statistics and throughput
- **Processes**: Top processes by CPU/memory usage

### File Explorer
- **Navigation**: Browse directories with drive selection
- **Search**: Recursive file/folder search with filters
- **Operations**: Create, delete, rename, upload, download
- **Sorting**: Multi-field sorting (name, size, date, type)
- **Folder Sizes**: Recursive size calculation with depth limiting
- **Security**: Path traversal protection and file validation

### Advanced Features
- **Auto Refresh**: Configurable real-time data updates
- **Responsive UI**: Mobile-friendly design
- **Visual Charts**: CPU and memory usage visualization
- **Error Handling**: Graceful error management and user feedback

## 🔧 API Endpoints

### System Monitoring
```
GET /api/system/all          # Complete system information
GET /api/system/cpu          # CPU metrics and usage
GET /api/system/memory       # Memory and swap usage
GET /api/system/disk         # Disk usage and partitions
GET /api/system/gpu          # GPU information and metrics
GET /api/system/battery      # Battery status and level
GET /api/system/network      # Network interface statistics
GET /api/system/processes    # Running process information
```

### File Management
```
GET /api/files/browse        # Browse directory contents
GET /api/files/search        # Search files and folders
GET /api/files/drives        # Available drives/mount points
GET /api/files/info          # File/folder detailed information
GET /api/files/read          # Read text file contents
GET /api/files/download      # Download file
POST /api/files/upload       # Upload file
POST /api/files/create_file  # Create new file
POST /api/files/create_directory # Create new folder
PUT /api/files/write         # Write file contents
PUT /api/files/rename        # Rename file/folder
DELETE /api/files/delete     # Delete file/folder
```

## 🛡️ Security Features

### Path Validation
- **Path Traversal Protection**: Prevents `../` attacks
- **Dangerous Path Blocking**: Blocks access to system directories
- **Input Sanitization**: Validates all user input

### File Upload Security
- **File Type Validation**: Whitelist of allowed extensions
- **Size Limits**: Maximum 50MB per file
- **Filename Validation**: Prevents malicious filenames
- **MIME Type Checking**: Additional content validation

### Access Control
- **Safe Default Paths**: Defaults to user home directory
- **Permission Handling**: Graceful handling of access denied errors
- **Error Masking**: Prevents information disclosure through errors

## ⚡ Performance Optimizations

### Folder Size Calculation
- **Depth Limiting**: Maximum 3 levels deep to prevent long operations
- **Permission Skipping**: Skips inaccessible folders efficiently
- **Optional Calculation**: Toggle to disable for faster browsing
- **Async Operations**: Non-blocking file system access

### GPU Monitoring
- **Fallback Detection**: Multiple detection methods for compatibility
- **Error Recovery**: Graceful degradation when GPU unavailable
- **Caching**: Reduces repeated hardware queries

### Frontend Performance
- **Efficient Sorting**: In-memory sorting without server requests
- **Event Debouncing**: Prevents excessive API calls
- **Lazy Loading**: Charts initialized only when needed

## 🧪 Testing

### Test Coverage
- **Unit Tests**: API endpoint functionality
- **Security Tests**: Path traversal and validation
- **Integration Tests**: End-to-end workflow testing
- **Error Handling**: Exception and edge case coverage

### Test Commands
```bash
# Run all tests
pytest tests/

# Run with coverage
pytest tests/ --cov=. --cov-report=html

# Run specific test categories
pytest tests/ -k "security"
pytest tests/ -k "file_explorer"
```

## 🚀 Installation & Setup

### Prerequisites
```bash
# Python 3.13+
python --version

# Virtual environment (recommended)
python -m venv paenv
```

### Installation
```bash
# Activate virtual environment
# Windows:
paenv\Scripts\activate
# Linux/Mac:
source paenv/bin/activate

# Install dependencies
pip install fastapi uvicorn aiofiles psutil jinja2 GPUtil

# Optional: Install for development
pip install pytest pytest-cov pytest-asyncio
```

### Running the Application
```bash
# Start the server
python main.py

# Access dashboard
# Browser: http://127.0.0.1:8000
```

## 🔧 Configuration

### Environment Variables
```bash
# Optional customization
export DASHBOARD_HOST=0.0.0.0      # Default: 127.0.0.1
export DASHBOARD_PORT=8080         # Default: 8000
export MAX_FILE_SIZE=104857600     # Default: 50MB
```

### GPU Monitoring Setup
The dashboard automatically detects available GPU monitoring methods:
1. **GPUtil** (preferred): `pip install GPUtil`
2. **nvidia-smi** (fallback): Requires NVIDIA drivers
3. **Windows WMI** (fallback): Built-in on Windows

## 🐛 Troubleshooting

### Common Issues

#### GPU Monitoring Not Available
```bash
# Check if GPUtil is installed
python -c "import GPUtil; print('GPUtil available')"

# Check if nvidia-smi is available
nvidia-smi

# Solution: Install GPUtil or NVIDIA drivers
pip install GPUtil
```

#### File Explorer Permission Errors
- **Cause**: Accessing restricted system folders
- **Solution**: Navigate to accessible directories (Documents, Desktop, etc.)
- **Security**: This is intentional behavior for system protection

#### Slow Folder Size Calculation
- **Cause**: Large directories with many files
- **Solution**: Disable "Show Folder Sizes" toggle for faster browsing
- **Alternative**: Depth limiting prevents infinite recursion

## 📊 Performance Metrics

### Typical Resource Usage
- **Memory**: ~50-100MB Python process
- **CPU**: <5% during normal operation
- **Network**: Minimal (local web server)
- **Disk I/O**: Moderate during folder size calculation

### Scalability Limits
- **File Listing**: Tested with 10,000+ files per directory
- **Search Results**: Limited to 1,000 results for performance
- **Folder Depth**: Maximum 3 levels for size calculation
- **Concurrent Users**: Single-user design (local access)

## 🔮 Future Enhancements

### Planned Features
- **WebSocket Integration**: Real-time updates without refresh
- **Theme Customization**: Dark/light mode toggle
- **Export Functions**: CSV/JSON data export
- **Advanced Filtering**: File type and size filters
- **User Preferences**: Persistent settings storage

### API Extensions
- **System Alerts**: Threshold-based notifications
- **Log Monitoring**: Real-time log file viewing
- **Service Management**: Start/stop system services
- **Remote Monitoring**: Multi-machine monitoring

## 📄 License & Credits

### Dependencies
- **FastAPI**: Modern Python web framework
- **Chart.js**: Beautiful charts and graphs
- **Font Awesome**: Icon library
- **psutil**: Cross-platform system monitoring

### Development
- **Author**: System Dashboard Team
- **Version**: 1.0.0
- **Python**: 3.13+ compatible
- **License**: MIT (modify as needed)

---

## 🚀 Quick Start

```bash
# 1. Clone and setup
cd system_dashboard
python -m venv paenv
paenv\Scripts\activate  # Windows
pip install fastapi uvicorn aiofiles psutil jinja2

# 2. Run
python main.py

# 3. Access
# Open browser: http://127.0.0.1:8000
```

**Your system dashboard is ready!** 🎉