# PC AI Assistant Dashboard - User Guide

## Table of Contents
1. [Overview](#overview)
2. [Features](#features)
3. [System Requirements](#system-requirements)
4. [Installation](#installation)
5. [First Time Setup](#first-time-setup)
6. [Using the Dashboard](#using-the-dashboard)
7. [System Monitor](#system-monitor)
8. [File Explorer](#file-explorer)
9. [Calendar/Schedule](#calendar-schedule)
10. [AI Assistant](#ai-assistant)
11. [Troubleshooting](#troubleshooting)
12. [FAQ](#faq)

## Overview

PC AI Assistant Dashboard is a comprehensive system monitoring and management tool that provides real-time insights into your computer's performance, file management capabilities, calendar scheduling, and AI-powered assistance - all through an intuitive web interface.

## Features

### 🖥️ System Monitoring
- **Real-time CPU, Memory, and Disk usage**
- **GPU monitoring and statistics**
- **Battery status and power management**
- **Network activity tracking**
- **Process management and monitoring**
- **Auto-refresh capabilities**

### 📁 File Management
- **Browse files and folders across all drives**
- **Upload and download files**
- **Create new files and folders**
- **File search with recursive capabilities**
- **Folder size calculations**
- **Security-validated file operations**

### 📅 Calendar & Scheduling
- **Day, Week, and Month views**
- **Create, edit, and delete events**
- **All-day and timed events**
- **Event categories and color coding**
- **Local calendar data storage**

### 🤖 AI Assistant
- **Chat with local LLMs via Ollama**
- **System information queries**
- **File operation assistance**
- **Contextual help and support**

## System Requirements

### Minimum Requirements
- **OS**: Windows 10/11, macOS 10.14+, or Linux Ubuntu 18.04+
- **Python**: 3.8 or higher
- **RAM**: 4GB (8GB recommended)
- **Storage**: 500MB free space
- **Browser**: Chrome 90+, Firefox 88+, Safari 14+, or Edge 90+

### Optional Components
- **Ollama**: For AI assistant functionality
- **GPU**: For enhanced system monitoring

## Installation

### Step 1: Clone the Repository
```bash
git clone https://github.com/shaktiaryan/PC-AI-Assistant.git
cd PC-AI-Assistant
```

### Step 2: Create Virtual Environment
```bash
# Windows
python -m venv paenv
paenv\Scripts\activate

# macOS/Linux
python3 -m venv paenv
source paenv/bin/activate
```

### Step 3: Install Dependencies
```bash
pip install -r requirements.txt
```

### Step 4: Verify Installation
```bash
python main.py --help
```

## First Time Setup

### 1. Configuration Check
Run the application for the first time:
```bash
python main.py
```

The server will start on `http://localhost:8000`

### 2. Browser Access
Open your web browser and navigate to:
```
http://localhost:8000
```

### 3. Initial Data
- The system will automatically create necessary data files
- Calendar data will be stored locally in `local_calendar_data.json`
- No external accounts or API keys required

### 4. Optional: AI Assistant Setup
To enable the AI Assistant tab:

1. **Install Ollama** (visit https://ollama.ai)
2. **Pull a model**:
   ```bash
   ollama pull llama2
   ```
3. **Restart the dashboard** - the AI tab will become functional

## Using the Dashboard

### Navigation
The dashboard features four main tabs accessible from the top navigation:

1. **System Monitor** 📊 - Real-time system statistics
2. **File Explorer** 📁 - File and folder management
3. **My Schedule** 📅 - Calendar and event management
4. **AI Assistant** 🤖 - Chat with local AI models

### Header Controls
- **Refresh Button**: Manually refresh all data
- **Auto Refresh**: Toggle automatic 5-second updates

## System Monitor

### Overview Panel
Displays essential system information:
- Operating system details
- Platform architecture
- System uptime
- Current user

### Performance Metrics

#### CPU Usage
- Real-time CPU utilization percentage
- Number of cores and threads
- Interactive chart display

#### Memory Usage
- Used vs. available RAM
- Memory percentage utilization
- Swap/virtual memory status

#### Disk Usage
- All mounted drives and partitions
- Used and available space per drive
- Percentage utilization with visual indicators

#### GPU Information
- Graphics card details
- GPU memory usage (if available)
- Temperature and performance metrics

#### Battery Status
- Current charge percentage
- Power source (battery/plugged in)
- Estimated time remaining

#### Network Activity
- Network interface statistics
- Data transfer rates
- Connection status

### Top Processes
Real-time list of running processes showing:
- Process ID (PID)
- Process name
- CPU usage percentage
- Memory usage percentage

## File Explorer

### Navigation
- **Path Bar**: Shows current directory location
- **Back/Up Buttons**: Navigate to parent directories
- **Go Button**: Navigate to specific paths
- **Drives Bar**: Quick access to all system drives

### File Operations

#### Browsing
- Click folders to navigate into them
- File icons indicate file types
- Hover for additional file information

#### Creating Content
- **New Folder**: Create directories
- **New File**: Create empty files
- **Upload**: Upload files from your computer

#### File Information
- File sizes displayed in human-readable format
- Last modified timestamps
- File type recognition

#### Search Functionality
- **Search Bar**: Find files and folders by name
- **Recursive Search**: Search within subdirectories
- **Real-time Results**: Instant search as you type

#### Security Features
- Path validation prevents directory traversal
- File type restrictions for uploads
- Size limits for file operations

## Calendar/Schedule

### View Options

#### Day View
- Displays events for a single day
- Shows event times and descriptions
- Click events to edit details

#### Week View
- Seven-day calendar grid
- Events displayed across the week
- Color-coded by category

#### Month View
- Full month calendar display
- Event indicators on dates
- Quick overview of busy days

### Event Management

#### Creating Events
1. Click "New Event" or double-click a date
2. Fill in event details:
   - **Title**: Event name (required)
   - **Description**: Additional details
   - **Category**: Color-coded categories
   - **Date Range**: Start and end dates
   - **Time**: Specific times or all-day events

#### Event Categories
- **Work**: Professional activities (blue)
- **Personal**: Personal appointments (red)
- **Health**: Medical appointments (green)
- **Social**: Social events (orange)
- **Education**: Learning activities (purple)
- **Travel**: Travel-related (teal)
- **Finance**: Financial activities (dark gray)
- **Other**: Miscellaneous (light gray)

#### Editing Events
- Click any event to open the edit dialog
- Modify any details and save changes
- Delete events with confirmation prompt

### Data Storage
- Events stored locally in JSON format
- Automatic backup on each change
- No external calendar sync required

## AI Assistant

### Prerequisites
The AI Assistant requires Ollama to be installed and running.

### Getting Started
1. **Verify Ollama Status**: The tab shows connection status
2. **Available Models**: Lists installed Ollama models
3. **Chat Interface**: Text-based conversation with AI

### Chat Features
- **Model Selection**: Choose from available models
- **Conversation History**: Persistent chat sessions
- **System Context**: AI has access to system information
- **File Assistance**: Get help with file operations

### Use Cases
- **System Troubleshooting**: Ask about performance issues
- **File Organization**: Get suggestions for file management
- **General Questions**: Assistance with various tasks
- **Learning**: Educational conversations about technology

## Troubleshooting

### Common Issues

#### Server Won't Start
**Problem**: Error starting the web server

**Solutions**:
1. Check if port 8000 is already in use
2. Ensure Python dependencies are installed
3. Verify virtual environment is activated
4. Check Python version compatibility

#### Page Won't Load
**Problem**: Browser shows connection errors

**Solutions**:
1. Verify server is running in terminal
2. Check firewall settings
3. Try a different browser
4. Clear browser cache and cookies

#### System Monitor Shows No Data
**Problem**: Empty or missing system information

**Solutions**:
1. Check system permissions
2. Restart the application
3. Verify OS compatibility
4. Check antivirus interference

#### File Explorer Access Denied
**Problem**: Cannot browse certain directories

**Solutions**:
1. Run application with appropriate permissions
2. Check folder access rights
3. Verify path validity
4. Try alternative navigation routes

#### Calendar Events Not Saving
**Problem**: Events disappear after creation

**Solutions**:
1. Check file write permissions
2. Verify disk space availability
3. Look for JSON syntax errors in logs
4. Restart application

#### AI Assistant Not Working
**Problem**: AI tab shows errors or no response

**Solutions**:
1. Verify Ollama installation and status
2. Check if models are downloaded
3. Restart Ollama service
4. Check network connectivity

### Performance Optimization

#### Slow Loading
- Disable auto-refresh for better performance
- Close unused browser tabs
- Reduce file explorer folder sizes
- Limit concurrent operations

#### High Resource Usage
- Adjust refresh intervals
- Monitor background processes
- Close unnecessary applications
- Consider system upgrades

### Logs and Debugging
- Check terminal output for error messages
- Browser developer console shows client-side errors
- Enable debug mode for detailed logging

## FAQ

### General Questions

**Q: Is internet connection required?**
A: No, the dashboard works entirely offline except for the AI assistant feature.

**Q: What data is collected or transmitted?**
A: All data stays on your local machine. No information is sent to external servers.

**Q: Can I customize the interface?**
A: The interface is designed to be user-friendly out of the box. Customization requires code modifications.

### Technical Questions

**Q: Which Python version should I use?**
A: Python 3.8 or higher is required. Python 3.9+ is recommended for best performance.

**Q: Can I run this on a server?**
A: Yes, but modify the host configuration in `main.py` for network access.

**Q: How do I backup my calendar data?**
A: Copy the `local_calendar_data.json` file to a safe location.

### Features

**Q: Can I sync with external calendars?**
A: Currently, the calendar is local-only. External sync features may be added in future versions.

**Q: Does it support multiple users?**
A: The current version is designed for single-user operation.

**Q: Can I add custom file operations?**
A: Yes, by extending the file explorer API endpoints.

### Troubleshooting

**Q: The application crashes on startup**
A: Check Python version, dependency installation, and system permissions.

**Q: Some features don't work**
A: Verify all dependencies are installed and your system meets the requirements.

**Q: How do I report bugs?**
A: Create an issue on the GitHub repository with detailed information about the problem.

---

## Support

For additional support:
- **GitHub Issues**: Report bugs and request features
- **Documentation**: Refer to technical documentation for advanced usage
- **Community**: Share experiences and solutions with other users

## Version Information

This user guide corresponds to PC AI Assistant Dashboard v1.0. Check the repository for updates and new features.

---

*Last updated: October 3, 2025*