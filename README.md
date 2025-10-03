# System Dashboard

A comprehensive web-based dashboard for system monitoring and file management.

## Features

- **Real-time System Monitoring**
  - CPU usage and temperature
  - GPU usage and memory
  - RAM and disk usage
  - Battery status (for laptops)
  - Network statistics

- **File Explorer**
  - Browse directories
  - Search files
  - View file details
  - Upload/download files
  - Basic file operations (create, delete, rename)

## Setup

1. Activate your virtual environment:
   ```cmd
   paenv\Scripts\activate.bat
   ```

2. Install dependencies:
   ```cmd
   pip install -r requirements.txt
   ```

3. Run the application:
   ```cmd
   python main.py
   ```

4. Open your browser and go to: http://127.0.0.1:8000

## API Documentation

Once running, visit http://127.0.0.1:8000/docs for interactive API documentation.

## Security Note

This dashboard provides file system access. Use appropriate security measures in production environments.