# PC AI Assistant Dashboard 🚀

A powerful, feature-rich system monitoring and management dashboard that combines real-time system metrics, file management, scheduling capabilities, and AI assistance in an intuitive web interface.

![License](https://img.shields.io/badge/license-MIT-blue.svg)
![Python](https://img.shields.io/badge/python-3.13+-green.svg)
![Platform](https://img.shields.io/badge/platform-Windows%20%7C%20Linux%20%7C%20macOS-lightgrey.svg)

## ✨ Key Features

### 🖥️ System Monitor
- **Real-time Performance Metrics**
  - CPU usage and temperature tracking
  - Memory utilization and swap status
  - GPU statistics with multi-card support
  - Disk usage across all drives
  - Network activity monitoring
  - Battery status for laptops
- **Process Management**
  - Top processes by resource usage
  - Process details and statistics
- **Visual Analytics**
  - Interactive performance charts
  - Real-time data updates
  - Historical data tracking

### 📁 File Explorer
- **Comprehensive File Management**
  - Multi-drive directory navigation
  - Advanced file search capabilities
  - Detailed file information
  - Upload/download functionality
  - Create, delete, rename operations
- **Security Features**
  - Path traversal protection
  - File type validation
  - Size limit enforcement
  - Permission handling

### 📅 Calendar & Scheduling
- **Event Management**
  - Multiple calendar views (day/week/month)
  - Event categories with color coding
  - Local data storage
  - Event search and filtering

### 🤖 AI Assistant
- **Intelligent Help**
  - Local LLM integration via Ollama
  - System information queries
  - File operation assistance
  - Context-aware responses

## 🚀 Quick Start

### Prerequisites
- Python 3.13 or higher
- Modern web browser (Chrome 90+, Firefox 88+, Safari 14+, Edge 90+)
- 4GB RAM minimum (8GB recommended)
- 500MB free disk space

### Installation

1. **Clone the Repository**
   ```bash
   git clone https://github.com/shaktiaryan/PC-AI-Assistant.git
   cd PC-AI-Assistant
   ```

2. **Create Virtual Environment**
   ```bash
   # Windows
   python -m venv paenv
   paenv\Scripts\activate

   # Linux/macOS
   python3 -m venv paenv
   source paenv/bin/activate
   ```

3. **Install Dependencies**
   ```bash
   pip install -r requirements.txt
   ```

4. **Start the Dashboard**
   ```bash
   python main.py
   ```

5. **Access the Dashboard**
   - Open your browser
   - Navigate to http://localhost:8000
   - Start exploring your system!

## 📚 Documentation

- [User Guide](USER_GUIDE.md) - Complete usage instructions
- [Technical Documentation](TECHNICAL_DOCS.md) - Developer guide and API reference
- [Technical Summary](TECH_SUMMARY.md) - Quick technical overview

## 🛡️ Security

The dashboard implements multiple security measures:
- Path traversal protection
- File type validation
- Size limits on uploads
- Input sanitization
- Error masking

For production deployment, review the security section in [Technical Documentation](TECHNICAL_DOCS.md).

## 🧪 Development

### Setting Up Development Environment
```bash
# Install development dependencies
pip install -r requirements-dev.txt

# Run tests
pytest tests/

# Check code coverage
pytest tests/ --cov=. --cov-report=html
```

### API Documentation
- Interactive API docs available at http://localhost:8000/docs when running
- Comprehensive API reference in [Technical Documentation](TECHNICAL_DOCS.md)

## 🤝 Contributing

Contributions are welcome! Please check our [Contributing Guidelines](CONTRIBUTING.md) for details on:
- Code style and standards
- Development workflow
- Testing requirements
- Pull request process

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙋 Support

- Check the [FAQ section](USER_GUIDE.md#faq) in the User Guide
- Search [existing issues](https://github.com/shaktiaryan/PC-AI-Assistant/issues)
- Create a new issue for bugs or feature requests

## 🌟 Acknowledgments

- FastAPI for the modern web framework
- Chart.js for beautiful visualizations
- Ollama for local LLM capabilities
- All our contributors and users

---

Made with ❤️ by the PC AI Assistant Team