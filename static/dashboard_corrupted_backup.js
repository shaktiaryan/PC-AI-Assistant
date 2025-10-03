// System Dashboard JavaScript

class SystemDashboard {
    constructor() {
        this.currentPath = '.';
        this.autoRefreshInterval = null;
        this.charts = {};
        this.currentItems = []; // Store current file list for sorting
        this.currentSort = { field: 'name', order: 'asc', foldersFirst: true };
        this.init();
    }

    init() {
        this.setupEventListeners();
        this.loadSystemData();
        this.loadFileExplorer();
        this.loadDrives();
        this.initCharts();
        this.updateSortIndicators();
        this.initSchedule();
    }

    setupEventListeners() {
        // Refresh button
        document.getElementById('refreshBtn').addEventListener('click', () => {
            this.loadSystemData();
        });

        // Auto refresh toggle
        document.getElementById('autoRefresh').addEventListener('change', (e) => {
            if (e.target.checked) {
                this.startAutoRefresh();
            } else {
                this.stopAutoRefresh();
            }
        });

        // File explorer controls
        document.getElementById('backBtn').addEventListener('click', () => this.goBack());
        document.getElementById('upBtn').addEventListener('click', () => this.goUp());
        document.getElementById('goBtn').addEventListener('click', () => this.goToPath());
        document.getElementById('pathInput').addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.goToPath();
        });

        // Folder size toggle
        document.getElementById('calculateSizes').addEventListener('change', () => {
            this.loadFileExplorer(this.currentPath);
        });

        // Sorting controls
        document.getElementById('sortBy').addEventListener('change', (e) => {
            this.currentSort.field = e.target.value;
            this.applySorting();
        });
        
        document.getElementById('sortOrder').addEventListener('change', (e) => {
            this.currentSort.order = e.target.value;
            this.applySorting();
        });
        
        document.getElementById('foldersFirst').addEventListener('change', (e) => {
            this.currentSort.foldersFirst = e.target.checked;
            this.applySorting();
        });

        // File actions
        document.getElementById('newFolderBtn').addEventListener('click', () => this.createFolder());
        document.getElementById('newFileBtn').addEventListener('click', () => this.createFile());
        document.getElementById('uploadBtn').addEventListener('click', () => {
            document.getElementById('uploadInput').click();
        });
        document.getElementById('uploadInput').addEventListener('change', (e) => this.uploadFiles(e));

        // Search
        document.getElementById('searchBtn').addEventListener('click', () => this.searchFiles());
        document.getElementById('searchInput').addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.searchFiles();
        });

        // Modal controls
        document.querySelector('.close').addEventListener('click', () => this.closeModal());
        window.addEventListener('click', (e) => {
            if (e.target === document.getElementById('modal')) {
                this.closeModal();
            }
        });
    }

    // System monitoring functions
    async loadSystemData() {
        try {
            const response = await fetch('/api/system/all');
            const data = await response.json();
            
            this.updateSystemOverview(data.overview);
            this.updateCPUInfo(data.cpu);
            this.updateMemoryInfo(data.memory);
            this.updateDiskInfo(data.disk);
            this.updateGPUInfo(data.gpu);
            this.updateBatteryInfo(data.battery);
            this.updateNetworkInfo(data.network);
            this.updateProcessInfo(data.top_processes);
            
        } catch (error) {
            console.error('Error loading system data:', error);
            this.showError('Failed to load system data');
        }
    }

    updateSystemOverview(data) {
        const html = `
            <div class="info-grid">
                <div><strong>Hostname:</strong> ${data.hostname}</div>
                <div><strong>Platform:</strong> ${data.platform} ${data.platform_release}</div>
                <div><strong>Architecture:</strong> ${data.architecture}</div>
                <div><strong>Processor:</strong> ${data.processor}</div>
                <div><strong>Boot Time:</strong> ${new Date(data.boot_time).toLocaleString()}</div>
                <div><strong>Users:</strong> ${data.users.length}</div>
            </div>
        `;
        document.getElementById('systemOverview').innerHTML = html;
    }

    updateCPUInfo(data) {
        // Update CPU chart
        if (this.charts.cpu) {
            this.charts.cpu.data.datasets[0].data = data.usage_per_core;
            this.charts.cpu.update();
        }

        // Update CPU info text
        const temp = data.temperatures ? Object.values(data.temperatures)[0]?.[0]?.current : 'N/A';
        const html = `
            <div>Overall Usage: <strong>${data.usage_percent}%</strong></div>
            <div>Cores: ${data.core_count.physical} physical, ${data.core_count.logical} logical</div>
            <div>Frequency: ${data.frequency.current ? data.frequency.current + ' MHz' : 'N/A'}</div>
            <div>Temperature: ${temp !== 'N/A' ? temp + '°C' : 'N/A'}</div>
        `;
        document.getElementById('cpuInfo').innerHTML = html;
    }

    updateMemoryInfo(data) {
        // Update memory chart
        if (this.charts.memory) {
            const usedPercent = data.virtual.percent;
            this.charts.memory.data.datasets[0].data = [usedPercent, 100 - usedPercent];
            this.charts.memory.update();
        }

        // Update memory info text
        const html = `
            <div>Used: <strong>${this.formatBytes(data.virtual.used)} (${data.virtual.percent}%)</strong></div>
            <div>Available: ${this.formatBytes(data.virtual.available)}</div>
            <div>Total: ${this.formatBytes(data.virtual.total)}</div>
            <div>Swap Used: ${this.formatBytes(data.swap.used)} (${data.swap.percent}%)</div>
        `;
        document.getElementById('memoryInfo').innerHTML = html;
    }

    updateDiskInfo(data) {
        let html = '<div class="disk-list">';
        data.partitions.forEach(partition => {
            const progressClass = partition.percent > 80 ? 'danger' : partition.percent > 60 ? 'warning' : '';
            html += `
                <div class="disk-item">
                    <div><strong>${partition.device}</strong> (${partition.file_system})</div>
                    <div>Mount: ${partition.mountpoint}</div>
                    <div class="progress">
                        <div class="progress-bar ${progressClass}" style="width: ${partition.percent}%">
                            ${partition.percent}%
                        </div>
                    </div>
                    <div>Used: ${this.formatBytes(partition.used)} / ${this.formatBytes(partition.total)}</div>
                </div>
            `;
        });
        html += '</div>';
        document.getElementById('diskInfo').innerHTML = html;
    }

    updateGPUInfo(data) {
        if (!data.available) {
            document.getElementById('gpuInfo').innerHTML = `
                <div class="status-warning">
                    <i class="fas fa-exclamation-triangle"></i> ${data.message || data.error || 'GPU monitoring not available'}
                </div>
            `;
            return;
        }

        let html = '<div class="gpu-list">';
        data.gpus.forEach(gpu => {
            html += `
                <div class="gpu-item">
                    <div><strong>${gpu.name}</strong></div>
                    <div>Load: <strong>${gpu.load}%</strong></div>
                    <div>Memory: ${gpu.memory_used}MB / ${gpu.memory_total}MB (${gpu.memory_util}%)</div>
                    <div>Temperature: ${gpu.temperature}°C</div>
                </div>
            `;
        });
        html += '</div>';
        document.getElementById('gpuInfo').innerHTML = html;
    }

    updateBatteryInfo(data) {
        if (!data.available) {
            document.getElementById('batteryInfo').innerHTML = `
                <div class="status-warning">
                    <i class="fas fa-plug"></i> ${data.message || 'No battery detected'}
                </div>
            `;
            return;
        }

        const batteryIcon = this.getBatteryIcon(data.percent);
        const timeLeft = data.seconds_left ? this.formatTime(data.seconds_left) : 'Unknown';
        const plugStatus = data.power_plugged ? 'Plugged in' : 'On battery';

        const html = `
            <div class="battery-status">
                <div><i class="fas ${batteryIcon}"></i> <strong>${data.percent}%</strong></div>
                <div>Status: ${plugStatus}</div>
                <div>Time remaining: ${timeLeft}</div>
                <div class="progress">
                    <div class="progress-bar" style="width: ${data.percent}%">${data.percent}%</div>
                </div>
            </div>
        `;
        document.getElementById('batteryInfo').innerHTML = html;
    }

    updateNetworkInfo(data) {
        const html = `
            <div class="network-stats">
                <div>Bytes Sent: <strong>${this.formatBytes(data.total_io.bytes_sent)}</strong></div>
                <div>Bytes Received: <strong>${this.formatBytes(data.total_io.bytes_recv)}</strong></div>
                <div>Packets Sent: ${data.total_io.packets_sent.toLocaleString()}</div>
                <div>Packets Received: ${data.total_io.packets_recv.toLocaleString()}</div>
                <div>Active Interfaces: ${Object.keys(data.interfaces).filter(name => data.interfaces[name].is_up).length}</div>
            </div>
        `;
        document.getElementById('networkInfo').innerHTML = html;
    }

    updateProcessInfo(processes) {
        let html = '<table class="process-table"><thead><tr><th>PID</th><th>Name</th><th>CPU %</th><th>Memory %</th><th>Status</th></tr></thead><tbody>';
        processes.forEach(proc => {
            html += `
                <tr>
                    <td>${proc.pid}</td>
                    <td>${proc.name || 'N/A'}</td>
                    <td>${(proc.cpu_percent || 0).toFixed(1)}%</td>
                    <td>${(proc.memory_percent || 0).toFixed(1)}%</td>
                    <td>${proc.status || 'N/A'}</td>
                </tr>
            `;
        });
        html += '</tbody></table>';
        document.getElementById('processInfo').innerHTML = html;
    }

    // File explorer functions
    async loadFileExplorer(path = null) {
        try {
            console.log('Loading file explorer for path:', path);
            
            // Check if folder size calculation is enabled
            const calculateSizes = document.getElementById('calculateSizes').checked;
            
            const url = path 
                ? `/api/files/browse?path=${encodeURIComponent(path)}&calculate_sizes=${calculateSizes}` 
                : `/api/files/browse?calculate_sizes=${calculateSizes}`;
            console.log('Requesting URL:', url);
            
            const response = await fetch(url);
            
            if (!response.ok) {
                const errorText = await response.text();
                console.error('Server error:', response.status, errorText);
                throw new Error(`Server error: ${response.status}`);
            }
            
            const data = await response.json();
            console.log('Received data:', data);
            
            this.currentPath = data.current_path;
            document.getElementById('pathInput').value = this.currentPath;
            
            // Store items for sorting
            this.currentItems = data.items;
            this.applySorting();
            
            // Show status if folder sizes are being calculated
            if (data.sizes_calculated) {
                console.log('Folder sizes calculated');
            }
            
        } catch (error) {
            console.error('Error loading file explorer:', error);
            this.showError(`Failed to load directory: ${error.message}`);
        }
    }

    updateFileList(items) {
        let html = '';
        items.forEach(item => {
            const icon = item.is_directory ? 'fa-folder' : this.getFileIcon(item.name);
            let size;
            
            if (item.is_directory && item.size === 0) {
                // Empty folder or couldn't calculate size
                size = '<span class="text-muted">-</span>';
            } else {
                size = this.formatBytes(item.size);
            }
            
            const modified = new Date(item.modified).toLocaleString();
            const type = item.is_directory ? 'Directory' : (item.mime_type || 'File');
            
            // Escape the path for JavaScript
            const escapedPath = item.path.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
            
            html += `
                <tr>
                    <td>
                        <i class="fas ${icon}"></i>
                        <span class="file-name ${item.is_directory ? 'directory' : ''}" 
                              onclick="dashboard.${item.is_directory ? 'openDirectory' : 'openFile'}('${escapedPath}')">
                            ${item.name}
                        </span>
                    </td>
                    <td>${size}</td>
                    <td>${modified}</td>
                    <td>${type}</td>
                    <td>
                        <button class="btn btn-warning btn-sm" onclick="dashboard.renameItem('${escapedPath}')">
                            <i class="fas fa-edit"></i>
                        </button>
                        <button class="btn btn-danger btn-sm" onclick="dashboard.deleteItem('${escapedPath}', ${item.is_directory})">
                            <i class="fas fa-trash"></i>
                        </button>
                        ${!item.is_directory ? `<button class="btn btn-info btn-sm" onclick="dashboard.downloadFile('${escapedPath}')"><i class="fas fa-download"></i></button>` : ''}
                    </td>
                </tr>
            `;
        });
        document.getElementById('fileList').innerHTML = html;
    }

    async loadDrives() {
        try {
            const response = await fetch('/api/files/drives');
            const drives = await response.json();
            
            let html = '<strong>Drives:</strong> ';
            drives.forEach(drive => {
                const escapedPath = drive.path.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
                html += `<button class="drive-button" onclick="dashboard.openDirectory('${escapedPath}')">${drive.name}</button>`;
            });
            
            document.getElementById('drivesBar').innerHTML = html;
        } catch (error) {
            console.error('Error loading drives:', error);
        }
    }

    // Chart initialization
    initCharts() {
        // CPU Chart
        const cpuCtx = document.getElementById('cpuChart').getContext('2d');
        this.charts.cpu = new Chart(cpuCtx, {
            type: 'bar',
            data: {
                labels: [],
                datasets: [{
                    label: 'CPU Usage %',
                    data: [],
                    backgroundColor: 'rgba(52, 152, 219, 0.8)',
                    borderColor: 'rgba(52, 152, 219, 1)',
                    borderWidth: 1
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    y: {
                        beginAtZero: true,
                        max: 100
                    }
                }
            }
        });

        // Memory Chart
        const memoryCtx = document.getElementById('memoryChart').getContext('2d');
        this.charts.memory = new Chart(memoryCtx, {
            type: 'doughnut',
            data: {
                labels: ['Used', 'Free'],
                datasets: [{
                    data: [0, 100],
                    backgroundColor: ['rgba(231, 76, 60, 0.8)', 'rgba(46, 204, 113, 0.8)'],
                    borderColor: ['rgba(231, 76, 60, 1)', 'rgba(46, 204, 113, 1)'],
                    borderWidth: 2
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false
            }
        });
    }

    // Sorting functions
    sortBy(field) {
        // Toggle order if clicking same field
        if (this.currentSort.field === field) {
            this.currentSort.order = this.currentSort.order === 'asc' ? 'desc' : 'asc';
        } else {
            this.currentSort.field = field;
            this.currentSort.order = 'asc';
        }
        
        // Update UI controls
        document.getElementById('sortBy').value = field;
        document.getElementById('sortOrder').value = this.currentSort.order;
        
        this.applySorting();
        this.updateSortIndicators();
    }

    applySorting() {
        if (!this.currentItems || this.currentItems.length === 0) return;
        
        const { field, order, foldersFirst } = this.currentSort;
        
        // Create a copy of items to sort
        let sortedItems = [...this.currentItems];
        
        // Sort function
        sortedItems.sort((a, b) => {
            // Folders first logic
            if (foldersFirst) {
                if (a.is_directory && !b.is_directory) return -1;
                if (!a.is_directory && b.is_directory) return 1;
            }
            
            let aVal, bVal;
            
            switch (field) {
                case 'name':
                    aVal = a.name.toLowerCase();
                    bVal = b.name.toLowerCase();
                    break;
                case 'size':
                    aVal = a.size || 0;
                    bVal = b.size || 0;
                    break;
                case 'modified':
                    aVal = new Date(a.modified).getTime();
                    bVal = new Date(b.modified).getTime();
                    break;
                case 'type':
                    aVal = a.is_directory ? 'Directory' : (a.mime_type || 'File');
                    bVal = b.is_directory ? 'Directory' : (b.mime_type || 'File');
                    aVal = aVal.toLowerCase();
                    bVal = bVal.toLowerCase();
                    break;
                default:
                    return 0;
            }
            
            // Compare values
            let result;
            if (typeof aVal === 'string') {
                result = aVal.localeCompare(bVal);
            } else {
                result = aVal - bVal;
            }
            
            // Apply sort order
            return order === 'desc' ? -result : result;
        });
        
        this.updateFileList(sortedItems);
    }

    updateSortIndicators() {
        // Reset all indicators
        document.querySelectorAll('.sortable i').forEach(icon => {
            icon.className = 'fas fa-sort';
        });
        
        // Update current sort indicator
        const currentIcon = document.getElementById(`sort-${this.currentSort.field}`);
        if (currentIcon) {
            currentIcon.className = `fas fa-sort-${this.currentSort.order === 'asc' ? 'up' : 'down'}`;
            currentIcon.closest('th').classList.add('active');
        }
        
        // Remove active class from other headers
        document.querySelectorAll('.sortable').forEach(th => {
            if (!th.classList.contains('active') || th.querySelector(`#sort-${this.currentSort.field}`)) {
                return;
            }
            th.classList.remove('active');
        });
    }

    // Utility functions
    formatBytes(bytes) {
        if (bytes === 0) return '0 B';
        const k = 1024;
        const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    }

    formatTime(seconds) {
        const hours = Math.floor(seconds / 3600);
        const minutes = Math.floor((seconds % 3600) / 60);
        if (hours > 0) {
            return `${hours}h ${minutes}m`;
        }
        return `${minutes}m`;
    }

    getBatteryIcon(percent) {
        if (percent > 75) return 'fa-battery-full battery-full';
        if (percent > 50) return 'fa-battery-three-quarters battery-three-quarters';
        if (percent > 25) return 'fa-battery-half battery-half';
        if (percent > 10) return 'fa-battery-quarter battery-quarter';
        return 'fa-battery-empty battery-empty';
    }

    getFileIcon(filename) {
        const ext = filename.split('.').pop().toLowerCase();
        const iconMap = {
            'txt': 'fa-file-text',
            'pdf': 'fa-file-pdf',
            'doc': 'fa-file-word',
            'docx': 'fa-file-word',
            'xls': 'fa-file-excel',
            'xlsx': 'fa-file-excel',
            'ppt': 'fa-file-powerpoint',
            'pptx': 'fa-file-powerpoint',
            'jpg': 'fa-file-image',
            'jpeg': 'fa-file-image',
            'png': 'fa-file-image',
            'gif': 'fa-file-image',
            'mp4': 'fa-file-video',
            'avi': 'fa-file-video',
            'mp3': 'fa-file-audio',
            'wav': 'fa-file-audio',
            'zip': 'fa-file-archive',
            'rar': 'fa-file-archive',
            '7z': 'fa-file-archive',
            'py': 'fa-file-code',
            'js': 'fa-file-code',
            'html': 'fa-file-code',
            'css': 'fa-file-code',
            'json': 'fa-file-code'
        };
        return iconMap[ext] || 'fa-file';
    }

    // File operations
    async openDirectory(path) {
        console.log('Opening directory:', path);
        await this.loadFileExplorer(path);
    }

    async openFile(path) {
        try {
            const response = await fetch(`/api/files/read?path=${encodeURIComponent(path)}`);
            if (response.ok) {
                const data = await response.json();
                this.showModal(`
                    <h3>File Content: ${path.split('/').pop()}</h3>
                    <textarea readonly style="width: 100%; height: 300px; font-family: monospace;">${data.content}</textarea>
                `);
            } else {
                this.downloadFile(path);
            }
        } catch (error) {
            this.downloadFile(path);
        }
    }

    downloadFile(path) {
        window.open(`/api/files/download?path=${encodeURIComponent(path)}`);
    }

    // Auto refresh
    startAutoRefresh() {
        this.autoRefreshInterval = setInterval(() => {
            this.loadSystemData();
        }, 5000);
    }

    stopAutoRefresh() {
        if (this.autoRefreshInterval) {
            clearInterval(this.autoRefreshInterval);
            this.autoRefreshInterval = null;
        }
    }

    // Modal functions
    showModal(content) {
        document.getElementById('modalBody').innerHTML = content;
        document.getElementById('modal').style.display = 'block';
    }

    closeModal() {
        document.getElementById('modal').style.display = 'none';
    }

    showError(message) {
        this.showModal(`<div class="error"><i class="fas fa-exclamation-triangle"></i> ${message}</div>`);
    }

    // Navigation functions
    goBack() {
        // Simple back navigation - could be enhanced with history
        this.goUp();
    }

    goUp() {
        const parts = this.currentPath.split(/[\\/]/);
        if (parts.length > 1) {
            parts.pop();
            const parentPath = parts.join('/') || '/';
            this.loadFileExplorer(parentPath);
        }
    }

    goToPath() {
        const path = document.getElementById('pathInput').value;
        this.loadFileExplorer(path);
    }

    // File manipulation functions
    async createFolder() {
        const name = prompt('Enter folder name:');
        if (name) {
            try {
                const response = await fetch('/api/files/create_directory', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                    body: `path=${encodeURIComponent(this.currentPath)}&name=${encodeURIComponent(name)}`
                });
                if (response.ok) {
                    this.loadFileExplorer(this.currentPath);
                } else {
                    const error = await response.json();
                    this.showError(error.detail);
                }
            } catch (error) {
                this.showError('Failed to create folder');
            }
        }
    }

    async createFile() {
        const name = prompt('Enter file name:');
        if (name) {
            try {
                const response = await fetch('/api/files/create_file', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                    body: `path=${encodeURIComponent(this.currentPath)}&name=${encodeURIComponent(name)}&content=`
                });
                if (response.ok) {
                    this.loadFileExplorer(this.currentPath);
                } else {
                    const error = await response.json();
                    this.showError(error.detail);
                }
            } catch (error) {
                this.showError('Failed to create file');
            }
        }
    }

    async uploadFiles(event) {
        const files = event.target.files;
        for (let file of files) {
            const formData = new FormData();
            formData.append('path', this.currentPath);
            formData.append('file', file);

            try {
                const response = await fetch('/api/files/upload', {
                    method: 'POST',
                    body: formData
                });
                if (!response.ok) {
                    const error = await response.json();
                    this.showError(`Failed to upload ${file.name}: ${error.detail}`);
                }
            } catch (error) {
                this.showError(`Failed to upload ${file.name}`);
            }
        }
        this.loadFileExplorer(this.currentPath);
        event.target.value = ''; // Reset input
    }

    async searchFiles() {
        const query = document.getElementById('searchInput').value;
        const recursive = document.getElementById('recursiveSearch').checked;
        
        if (!query) return;

        try {
            const response = await fetch(`/api/files/search?query=${encodeURIComponent(query)}&path=${encodeURIComponent(this.currentPath)}&recursive=${recursive}`);
            const data = await response.json();
            
            // Store search results for sorting
            this.currentItems = data.results;
            this.applySorting();
            
        } catch (error) {
            this.showError('Search failed');
        }
    }

    async renameItem(path) {
        const newName = prompt('Enter new name:', path.split(/[\\/]/).pop());
        if (newName) {
            try {
                const response = await fetch('/api/files/rename', {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                    body: `old_path=${encodeURIComponent(path)}&new_name=${encodeURIComponent(newName)}`
                });
                if (response.ok) {
                    this.loadFileExplorer(this.currentPath);
                } else {
                    const error = await response.json();
                    this.showError(error.detail);
                }
            } catch (error) {
                this.showError('Failed to rename item');
            }
        }
    }

    async deleteItem(path, isDirectory) {
        const confirmed = confirm(`Are you sure you want to delete ${path.split(/[\\/]/).pop()}?`);
        if (confirmed) {
            try {
                const response = await fetch(`/api/files/delete?path=${encodeURIComponent(path)}&force=${isDirectory}`, {
                    method: 'DELETE'
                });
                if (response.ok) {
                    this.loadFileExplorer(this.currentPath);
                } else {
                    const error = await response.json();
                    this.showError(error.detail);
                }
            } catch (error) {
                this.showError('Failed to delete item');
            }
        }
    }

    // Schedule functionality
    initSchedule() {
        this.currentDate = new Date();
        this.currentView = 'day';
        this.isGoogleCalendarConnected = false;
        this.events = [];
        
        this.setupScheduleEventListeners();
        this.generateTimeSlots();
        this.updateCurrentDateDisplay();
        this.checkLocalCalendarStatus();
    }

    setupScheduleEventListeners() {
        // View toggle buttons
        document.getElementById('dayViewBtn').addEventListener('click', () => this.switchView('day'));
        // Week view button disabled - functionality removed
        document.getElementById('weekViewBtn').addEventListener('click', () => {
            alert('Week view has been removed');
        });
        document.getElementById('monthViewBtn').addEventListener('click', () => this.switchView('month'));

        // Navigation buttons
        document.getElementById('prevBtn').addEventListener('click', () => this.navigatePrevious());
        document.getElementById('nextBtn').addEventListener('click', () => this.navigateNext());
        document.getElementById('todayBtn').addEventListener('click', () => this.goToToday());

        // Add event button
        document.getElementById('addEventBtn').addEventListener('click', () => this.openEventForm());

        // Event form
        document.getElementById('eventForm').addEventListener('submit', (e) => this.saveEvent(e));
        document.getElementById('cancelEventBtn').addEventListener('click', () => this.closeEventForm());
        document.getElementById('deleteEventBtn').addEventListener('click', () => this.deleteEvent());
    }

    switchView(view) {
        console.log(`=== SWITCHING TO ${view.toUpperCase()} VIEW ===`);
        console.log('Previous view:', this.currentView);
        console.log('Current events loaded:', this.events.length);
        
        this.currentView = view;
        
        // Update button states
        document.querySelectorAll('.view-toggle .btn').forEach(btn => btn.classList.remove('active'));
        document.getElementById(view + 'ViewBtn').classList.add('active');
        
        // Show/hide views
        document.querySelectorAll('.schedule-view').forEach(viewEl => viewEl.classList.remove('active'));
        document.getElementById(view + 'View').classList.add('active');
        
        // Load events for the new view
        console.log('About to call loadLocalCalendarEvents for', view, 'view');
        this.loadLocalCalendarEvents();
    }

    navigatePrevious() {
        switch(this.currentView) {
            case 'day':
                this.currentDate.setDate(this.currentDate.getDate() - 1);
                break;
            case 'month':
                this.currentDate.setMonth(this.currentDate.getMonth() - 1);
                break;
        }
        this.updateCurrentDateDisplay();
        this.renderCurrentView();
    }

    navigateNext() {
        switch(this.currentView) {
            case 'day':
                this.currentDate.setDate(this.currentDate.getDate() + 1);
                break;
            case 'week':
                this.currentDate.setDate(this.currentDate.getDate() + 7);
                break;
            case 'month':
                this.currentDate.setMonth(this.currentDate.getMonth() + 1);
                break;
        }
        this.updateCurrentDateDisplay();
        this.renderCurrentView();
    }

    goToToday() {
        this.currentDate = new Date();
        this.updateCurrentDateDisplay();
        this.renderCurrentView();
    }

    // Google Calendar Integration
    async checkLocalCalendarStatus() {
        try {
            const response = await fetch('/api/calendar/status');
            const data = await response.json();
            this.isCalendarConnected = data.connected;
            
            if (this.isCalendarConnected) {
                this.loadLocalCalendarEvents();
                this.updateCalendarStatus('Local Calendar ready', 'success');
            } else {
                this.updateCalendarStatus('Calendar initialization failed', 'error');
            }
        } catch (error) {
            console.error('Error checking local calendar status:', error);
            this.updateCalendarStatus('Failed to initialize calendar', 'error');
        }
    }

    async loadLocalCalendarEvents() {
        console.log('=== LOADING EVENTS ===');
        console.log('Current view:', this.currentView);
        console.log('Current date:', this.currentDate.toISOString().split('T')[0]);
        
        try {
            let startDate, endDate;
            
            if (this.currentView === 'week') {
                // For week view, load the current week
                const currentDate = new Date(this.currentDate);
                const dayOfWeek = currentDate.getDay();
                startDate = new Date(currentDate);
                startDate.setDate(currentDate.getDate() - (dayOfWeek === 0 ? 6 : dayOfWeek - 1));
                endDate = new Date(startDate);
                endDate.setDate(startDate.getDate() + 6);
                console.log('Week view - calculated date range:', startDate.toISOString().split('T')[0], 'to', endDate.toISOString().split('T')[0]);
            } else if (this.currentView === 'day') {
                // For day view, load just the current day
                startDate = new Date(this.currentDate);
                endDate = new Date(this.currentDate);
                console.log('Day view - loading date:', startDate.toISOString().split('T')[0]);
            } else {
                // For month view, load the entire month
                startDate = new Date(this.currentDate);
                startDate.setDate(1); // First day of month
                
                endDate = new Date(this.currentDate);
                endDate.setMonth(endDate.getMonth() + 1);
                endDate.setDate(0); // Last day of month
                console.log('Month view - calculated date range:', startDate.toISOString().split('T')[0], 'to', endDate.toISOString().split('T')[0]);
            }
            
            console.log('Requesting events from:', startDate.toISOString().split('T')[0], 'to:', endDate.toISOString().split('T')[0]);
            
            const response = await fetch(`/api/calendar/events?start_date=${startDate.toISOString().split('T')[0]}&end_date=${endDate.toISOString().split('T')[0]}`);
            const data = await response.json();
            
            console.log('API Response received:', data);
            
            this.events = data.events || [];
            console.log('Loaded events count:', this.events.length);
            console.log('Loaded events:', this.events);
            
            console.log('About to call renderCurrentView for', this.currentView);
            this.renderCurrentView();
            this.updateCalendarStatus(`Loaded ${this.events.length} events`, 'success');
            
        } catch (error) {
            console.error('Error loading calendar events:', error);
            this.updateCalendarStatus('Failed to load events', 'error');
        }
    }

    async createLocalCalendarEvent(eventData) {
        try {
            console.log('Creating event with data:', eventData);
            const response = await fetch('/api/calendar/events', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(eventData)
            });
            
            const result = await response.json();
            console.log('Create event response:', result);
            
            if (response.ok) {
                this.updateCalendarStatus('Event created successfully', 'success');
                this.loadLocalCalendarEvents(); // Refresh events
                return result;
            } else {
                console.error('Error creating event:', result);
                alert(`Error creating event: ${result.detail || 'Unknown error'}`);
                throw new Error(result.detail || 'Failed to create event');
            }
        } catch (error) {
            console.error('Error creating event:', error);
            this.updateCalendarStatus('Failed to create event', 'error');
            alert(`Error saving event: ${error.message}`);
            throw error;
        }
    }

    async updateLocalCalendarEvent(eventId, eventData) {
        try {
            console.log('Updating event with data:', eventData);
            const response = await fetch(`/api/calendar/events/${eventId}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(eventData)
            });
            
            const result = await response.json();
            console.log('Update event response:', result);
            
            if (response.ok) {
                this.updateCalendarStatus('Event updated successfully', 'success');
                this.loadLocalCalendarEvents(); // Refresh events
                return result;
            } else {
                console.error('Error updating event:', result);
                alert(`Error updating event: ${result.detail || 'Unknown error'}`);
                throw new Error(result.detail || 'Failed to update event');
            }
        } catch (error) {
            console.error('Error updating event:', error);
            this.updateCalendarStatus('Failed to update event', 'error');
            alert(`Error saving event: ${error.message}`);
            throw error;
        }
    }

    async deleteLocalCalendarEvent(eventId) {
        try {
            const response = await fetch(`/api/calendar/events/${eventId}`, {
                method: 'DELETE'
            });
            
            const result = await response.json();
            
            if (response.ok) {
                this.updateCalendarStatus('Event deleted successfully', 'success');
                this.loadLocalCalendarEvents(); // Refresh events
                return result;
            } else {
                throw new Error(result.detail || 'Failed to delete event');
            }
        } catch (error) {
            console.error('Error deleting event:', error);
            this.updateCalendarStatus('Failed to delete event', 'error');
            throw error;
        }
    }

    updateCalendarStatus(message, type) {
        // Create or update status indicator
        let statusDiv = document.getElementById('calendarStatus');
        if (!statusDiv) {
            statusDiv = document.createElement('div');
            statusDiv.id = 'calendarStatus';
            statusDiv.className = 'calendar-status';
            document.querySelector('.schedule-header').appendChild(statusDiv);
        }
        
        statusDiv.className = `calendar-status ${type}`;
        statusDiv.innerHTML = `<i class="fas fa-${type === 'success' ? 'check-circle' : 'exclamation-triangle'}"></i> ${message}`;
        
        // Auto-hide after 5 seconds
        setTimeout(() => {
            if (statusDiv.parentNode) {
                statusDiv.remove();
            }
        }, 5000);
    }

    updateCurrentDateDisplay() {
        const options = { 
            weekday: 'long', 
            year: 'numeric', 
            month: 'long', 
            day: 'numeric' 
        };
        
        let displayText;
        switch(this.currentView) {
            case 'day':
                displayText = this.currentDate.toLocaleDateString('en-US', options);
                break;
            case 'week':
                const weekStart = new Date(this.currentDate);
                weekStart.setDate(this.currentDate.getDate() - this.currentDate.getDay());
                const weekEnd = new Date(weekStart);
                weekEnd.setDate(weekStart.getDate() + 6);
                displayText = `${weekStart.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} - ${weekEnd.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}`;
                break;
            case 'month':
                displayText = this.currentDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
                break;
        }
        
        document.getElementById('currentDate').innerHTML = `<h3>${displayText}</h3>`;
    }

    generateTimeSlots() {
        const timeColumn = document.querySelector('.time-column');
        timeColumn.innerHTML = '';
        
        for (let hour = 0; hour < 24; hour++) {
            const timeSlot = document.createElement('div');
            timeSlot.className = 'time-slot';
            timeSlot.textContent = `${hour.toString().padStart(2, '0')}:00`;
            timeColumn.appendChild(timeSlot);
        }
    }

    renderCurrentView() {
        console.log('=== renderCurrentView called for:', this.currentView, '===');
        console.log('Events available for rendering:', this.events.length);
        
        // Clear any existing intervals
        if (this.timeUpdateInterval) {
            clearInterval(this.timeUpdateInterval);
            this.timeUpdateInterval = null;
        }
        
        // Remove any existing current time indicators
        const existingIndicators = document.querySelectorAll('.week-current-time');
        existingIndicators.forEach(indicator => indicator.remove());
        
        switch(this.currentView) {
            case 'day':
                console.log('Calling renderDayView()');
                this.renderDayView();
                break;
            case 'week':
                console.log('Calling renderWeekView()');
                this.renderWeekView();
                break;
            case 'month':
                console.log('Calling renderMonthView()');
                this.renderMonthView();
                break;
            default:
                console.warn('Unknown view:', this.currentView);
                break;
        }
        
        console.log('=== renderCurrentView completed ===');
    }

    renderDayView() {
        console.log('=== DAY VIEW DEBUG ===');
        console.log('Day view current date:', this.currentDate.toISOString().split('T')[0]);
        console.log('Day view all events:', this.events);
        
        const eventsContainer = document.getElementById('dayEvents');
        eventsContainer.innerHTML = '';
        
        const dayEvents = this.getEventsForDate(this.currentDate);
        console.log('Day view events for current date:', dayEvents);
        
        dayEvents.forEach(event => {
            const eventElement = document.createElement('div');
            const isMultiDay = this.isMultiDayEvent(event);
            eventElement.className = `event-item ${event.category}${isMultiDay ? ' multi-day-event' : ''}`;
            
            // Use formatted title for multi-day events
            const currentDateStr = this.currentDate.toISOString().split('T')[0];
            eventElement.textContent = this.formatEventTitle(event, currentDateStr);
            
            // Only show time-based positioning for non-all-day events
            if (event.startTime && event.endTime) {
                eventElement.style.top = this.getEventPosition(event.startTime);
                eventElement.style.height = this.getEventHeight(event.startTime, event.endTime);
            } else {
                // All-day events appear at the top
                eventElement.classList.add('all-day-event');
                eventElement.style.top = '0px';
                eventElement.style.height = '30px';
            }
            
            eventElement.addEventListener('click', () => this.editEvent(event));
            eventsContainer.appendChild(eventElement);
        });
    }

    renderWeekView() {
        // Week view removed - functionality deleted
        console.log('Week view has been removed');
        const weekEvents = document.getElementById('weekEvents');
        if (weekEvents) {
            weekEvents.innerHTML = '<div style="padding: 20px; text-align: center;">Week view has been removed</div>';
        }
    }


    // Week view debug functions (simplified stubs)
    debugWeekView() {
        console.log('Week view debugging removed');
    }

    scrollToCurrentTime() {
        console.log('Week view scroll functionality removed');
    }

    addCurrentTimeIndicator() {
        console.log('Week view time indicator functionality removed');
    }

    renderMonthView() {
            const dayDate = new Date(startOfWeek);
            dayDate.setDate(startOfWeek.getDate() + i);
            const dayDateString = dayDate.toISOString().split('T')[0];
            
            console.log(`🗓️ Processing day ${i}: ${dayDateString}`);
            console.log(`📊 Total events available: ${this.events.length}`);
            
            const dayEvents = this.getEventsForDate(dayDate);
            console.log(`📅 Events found for ${dayDateString}: ${dayEvents.length}`);
            
            if (dayEvents.length > 0) {
                console.log(`📋 Event details for ${dayDateString}:`, dayEvents);
                console.log(`📋 First event all_day property:`, dayEvents[0].all_day);
                console.log(`📋 First event all_day type:`, typeof dayEvents[0].all_day);
            }
            
            const allDayEvents = dayEvents.filter(event => {
                console.log(`🔍 Filtering event ${event.title}: all_day = ${event.all_day} (type: ${typeof event.all_day})`);
                return event.all_day;
            });
            
            console.log(`All-day events for ${dayDateString}:`, allDayEvents.length);
            console.log(`🎯 All-day events array:`, allDayEvents);
            
            if (dayDateString === '2025-10-03' || dayDateString === '2025-10-04' || dayDateString === '2025-10-05') {
                console.log(`🔍 DETAILED DEBUG for ${dayDateString}:`);
                console.log('  dayEvents:', dayEvents);
                console.log('  allDayEvents:', allDayEvents);
                console.log('  allDayEvents.length:', allDayEvents.length);
            }
            
            weekHTML += `
                <div class="week-allday-column" data-date="${dayDateString}">
            `;
            
            allDayEvents.forEach((event) => {
                const isMultiDay = this.isMultiDayEvent(event);
                const eventTitle = this.formatEventTitle(event, dayDate);
                const multiDayClass = isMultiDay ? 'multi-day-event' : '';
                
                console.log(`Rendering all-day event: ${event.title} as "${eventTitle}"`);
                
                weekHTML += `
                    <div class="week-allday-event ${multiDayClass}" 
                         onclick="dashboard.editEvent(${JSON.stringify(event).replace(/"/g, '&quot;')})">
                        ${eventTitle}
                    </div>
                `;
            });
            
            weekHTML += `</div>`;
        }
        
        weekHTML += `
                </div>
                
                <!-- Time grid -->
                <div class="week-time-grid">
                    <div class="week-time-column">
        `;
        
        // Generate time slots
        for (let hour = 0; hour < 24; hour++) {
            const timeLabel = hour === 0 ? '12:00 AM' : 
                             hour === 12 ? '12:00 PM' :
                             hour < 12 ? `${hour}:00 AM` : 
                             `${hour - 12}:00 PM`;
            
            weekHTML += `
                <div class="week-time-slot" data-hour="${hour}">
                    ${timeLabel}
                </div>
            `;
        }
        
        weekHTML += `
                    </div>
                    <div class="week-events-grid">
        `;
        
        // Generate day columns with timed events
        for (let i = 0; i < 7; i++) {
            const dayDate = new Date(startOfWeek);
            dayDate.setDate(startOfWeek.getDate() + i);
            const dayDateString = dayDate.toISOString().split('T')[0];
            const dayEvents = this.getEventsForDate(dayDate);
            const timedEvents = dayEvents.filter(event => !event.all_day);
            
            console.log(`Timed events for ${dayDateString}:`, timedEvents.length);
            
            weekHTML += `
                <div class="week-day-events" data-date="${dayDateString}">
            `;
            
            // Process timed events with overlap detection
            const positionedEvents = this.calculateEventPositions(timedEvents);
            
            positionedEvents.forEach((eventInfo) => {
                const { event, left, width, top, height, column } = eventInfo;
                const isMultiDay = this.isMultiDayEvent(event);
                const eventTitle = this.formatEventTitle(event, dayDate);
                const multiDayClass = isMultiDay ? 'multi-day-event' : '';
                const columnClass = `column-${column}`;
                
                console.log(`Rendering timed event: ${event.title} as "${eventTitle}"`);
                
                weekHTML += `
                    <div class="week-timed-event ${multiDayClass} ${columnClass}" 
                         style="top: ${top}; height: ${height}; left: ${left}%; width: ${width}%;"
                         title="${event.title} (${event.startTime} - ${event.endTime})"
                         onclick="dashboard.editEvent(${JSON.stringify(event).replace(/"/g, '&quot;')})">
                        <div class="event-title">${eventTitle}</div>
                        <div class="event-time">${event.startTime} - ${event.endTime}</div>
                    </div>
                `;
            });
            
            weekHTML += `</div>`;
        }
        
        weekHTML += `
                    </div>
                </div>
            </div>
        `;
        
        console.log('Setting proper week view HTML');
        console.log('📄 Final weekHTML length:', weekHTML.length);
        console.log('📄 HTML contains all-day section:', weekHTML.includes('week-allday-row'));
        console.log('📄 HTML contains test event:', weekHTML.includes('test'));
        
        // Log a preview of the all-day section
        const allDayStart = weekHTML.indexOf('week-allday-row');
        const allDayEnd = weekHTML.indexOf('week-time-grid');
        if (allDayStart > -1 && allDayEnd > -1) {
            console.log('📄 All-day section preview:', weekHTML.substring(allDayStart, allDayEnd));
        }
        
        weekEvents.innerHTML = weekHTML;
        
        console.log('📄 DOM updated, checking if events are in DOM');
        const allDayEvents = weekEvents.querySelectorAll('.week-allday-event');
        console.log('📄 All-day events found in DOM:', allDayEvents.length);
        allDayEvents.forEach((eventEl, i) => {
            console.log(`📄 Event ${i}:`, eventEl.textContent, 'visible:', eventEl.offsetHeight > 0);
        });
        
        this.addCurrentTimeIndicator();
        this.scrollToCurrentTime();
    }

    // Debug function to manually test week view data processing
    debugWeekView() {
        console.log('=== MANUAL WEEK VIEW DEBUG ===');
        console.log('Current date:', this.currentDate);
        console.log('Current view:', this.currentView);
        console.log('Total events loaded:', this.events.length);
        console.log('All events:', this.events);
        
        // Get the start of the week (Monday)
        const currentDate = new Date(this.currentDate);
        const dayOfWeek = currentDate.getDay();
        const startOfWeek = new Date(currentDate);
        startOfWeek.setDate(currentDate.getDate() - (dayOfWeek === 0 ? 6 : dayOfWeek - 1));
        
        console.log('Week start date:', startOfWeek.toISOString().split('T')[0]);
        
        // Test each day of the week
        for (let i = 0; i < 7; i++) {
            const dayDate = new Date(startOfWeek);
            dayDate.setDate(startOfWeek.getDate() + i);
            const dayDateString = dayDate.toISOString().split('T')[0];
            const dayEvents = this.getEventsForDate(dayDate);
            
            console.log(`\n--- ${dayDateString} ---`);
            console.log('Events found:', dayEvents.length);
            if (dayEvents.length > 0) {
                dayEvents.forEach(event => {
                    console.log(`  Event: ${event.title} (${event.start_date} to ${event.end_date})`);
                    console.log(`    All-day: ${event.all_day}, Category: ${event.category}`);
                });
            }
        }
        
        return 'Week view debug complete - check console logs above';
    }

    scrollToCurrentTime() {
        const now = new Date();
        const currentHour = now.getHours();
        const currentMinute = now.getMinutes();
        const totalMinutes = currentHour * 60 + currentMinute;
        
        // Calculate scroll position (45px offset + time position - half viewport)
        const pixelsPerMinute = 60 / 60;
        const scrollPosition = 45 + (totalMinutes * pixelsPerMinute) - 200;
        
        const weekGrid = document.querySelector('.week-grid');
        if (weekGrid && scrollPosition > 0) {
            weekGrid.scrollTo({
                top: scrollPosition,
                behavior: 'smooth'
            });
        }
    }
    
    addCurrentTimeIndicator() {
        // Remove existing indicator
        const existingIndicator = document.querySelector('.week-current-time');
        if (existingIndicator) {
            existingIndicator.remove();
        }
        
        const now = new Date();
        const currentHour = now.getHours();
        const currentMinute = now.getMinutes();
        const totalMinutes = currentHour * 60 + currentMinute;
        
        // Format current time
        const timeString = now.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'});
        
        // Calculate position (45px offset for all-day section + time position)
        const pixelsPerMinute = 60 / 60; // 60px per hour
        const topPosition = 45 + (totalMinutes * pixelsPerMinute);
        
        // Create current time indicator
        const timeIndicator = document.createElement('div');
        timeIndicator.className = 'week-current-time';
        timeIndicator.style.top = `${topPosition}px`;
        timeIndicator.setAttribute('data-time', timeString);
        
        // Add to week grid
        const weekGrid = document.querySelector('.week-grid');
        if (weekGrid) {
            weekGrid.appendChild(timeIndicator);
        }
    }

    renderMonthView() {
        console.log('=== MONTH VIEW DEBUG ===');
        console.log('Month view current date:', this.currentDate.toISOString().split('T')[0]);
        console.log('Month view all events:', this.events);
        
        const monthCalendar = document.getElementById('monthCalendar');
        
        // Get first day of the month
        const currentDate = new Date(this.currentDate);
        const firstDay = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1);
        const lastDay = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0);
        
        // Get first Monday to display (might be from previous month)
        const startDate = new Date(firstDay);
        const dayOfWeek = firstDay.getDay();
        startDate.setDate(firstDay.getDate() - (dayOfWeek === 0 ? 6 : dayOfWeek - 1));
        
        let monthHTML = `
            <div class="month-container">
                <div class="month-header">
                    <div class="month-day-name">Mon</div>
                    <div class="month-day-name">Tue</div>
                    <div class="month-day-name">Wed</div>
                    <div class="month-day-name">Thu</div>
                    <div class="month-day-name">Fri</div>
                    <div class="month-day-name">Sat</div>
                    <div class="month-day-name">Sun</div>
                </div>
                <div class="month-grid">
        `;
        
        // Generate 6 weeks (42 days)
        for (let week = 0; week < 6; week++) {
            monthHTML += '<div class="month-week">';
            
            for (let day = 0; day < 7; day++) {
                const cellDate = new Date(startDate);
                cellDate.setDate(startDate.getDate() + (week * 7) + day);
                
                const isCurrentMonth = cellDate.getMonth() === currentDate.getMonth();
                const isToday = cellDate.toDateString() === new Date().toDateString();
                const isSelected = cellDate.toDateString() === currentDate.toDateString();
                
                const dayEvents = this.getEventsForDate(cellDate);
                
                // Debug for today specifically
                if (cellDate.toISOString().split('T')[0] === '2025-10-03') {
                    console.log('Month view events for 2025-10-03:', dayEvents);
                }
                
                let cellClass = 'month-day';
                if (!isCurrentMonth) cellClass += ' other-month';
                if (isToday) cellClass += ' today';
                if (isSelected) cellClass += ' selected';
                
                monthHTML += `
                    <div class="${cellClass}" 
                         data-date="${cellDate.toISOString().split('T')[0]}"
                         onclick="dashboard.schedule.selectDate('${cellDate.toISOString().split('T')[0]}')">
                        <div class="month-day-number">${cellDate.getDate()}</div>
                        <div class="month-day-events">
                `;
                
                // Add events for this day (max 3 visible)
                dayEvents.slice(0, 3).forEach(event => {
                    const cellDateStr = cellDate.toISOString().split('T')[0];
                    const formattedTitle = this.formatEventTitle(event, cellDateStr);
                    const isMultiDay = this.isMultiDayEvent(event);
                    
                    monthHTML += `
                        <div class="month-event${isMultiDay ? ' multi-day-event' : ''}" 
                             onclick="event.stopPropagation(); dashboard.editEvent(${JSON.stringify(event).replace(/"/g, '&quot;')})">
                            <span class="event-dot" style="background-color: ${this.getCategoryColor(event.category)}"></span>
                            <span class="event-text">${formattedTitle}</span>
                        </div>
                    `;
                });
                
                // Show "more" indicator if there are additional events
                if (dayEvents.length > 3) {
                    monthHTML += `
                        <div class="month-more-events">
                            +${dayEvents.length - 3} more
                        </div>
                    `;
                }
                
                monthHTML += `
                        </div>
                    </div>
                `;
            }
            
            monthHTML += '</div>';
        }
        
        monthHTML += `
                </div>
            </div>
        `;
        
        monthCalendar.innerHTML = monthHTML;
    }

    getEventsForDate(date) {
        const dateString = date.toISOString().split('T')[0];
        
        console.log(`🔍 getEventsForDate called with: ${dateString}`);
        console.log(`📊 Total events to filter: ${this.events.length}`);
        console.log(`📝 All events:`, this.events);
        
        const filteredEvents = this.events.filter(event => {
            // Handle both old format (date) and new format (start_date/end_date)
            const eventStartDate = event.start_date || event.date;
            const eventEndDate = event.end_date || event.date;
            
            console.log(`  🎯 Checking event: ${event.title}`);
            console.log(`    Start: ${eventStartDate}, End: ${eventEndDate}`);
            console.log(`    Target date: ${dateString}`);
            
            // Check if the given date falls within the event's date range
            const isInRange = eventStartDate && eventEndDate && 
                   dateString >= eventStartDate && 
                   dateString <= eventEndDate;
                   
            console.log(`    In range: ${isInRange}`);
            return isInRange;
        });
        
        console.log(`✅ Filtered events for ${dateString}:`, filteredEvents);
        return filteredEvents;
    }

    getEventPosition(startTime) {
        const [hours, minutes] = startTime.split(':').map(Number);
        const totalMinutes = hours * 60 + minutes;
        const pixelsPerMinute = 50 / 60; // 50px per hour
        return `${totalMinutes * pixelsPerMinute}px`;
    }

    getEventHeight(startTime, endTime) {
        const [startHours, startMinutes] = startTime.split(':').map(Number);
        const [endHours, endMinutes] = endTime.split(':').map(Number);
        
        const startTotalMinutes = startHours * 60 + startMinutes;
        const endTotalMinutes = endHours * 60 + endMinutes;
        const duration = endTotalMinutes - startTotalMinutes;
        
        const pixelsPerMinute = 50 / 60;
        return `${Math.max(duration * pixelsPerMinute, 20)}px`;
    }

    calculateEventPositions(events) {
        console.log('calculateEventPositions input:', events);
        if (events.length === 0) return [];
        
        // Filter out events without valid time information
        const validEvents = events.filter(event => {
            const hasValidTime = event.startTime && event.endTime && 
                               event.startTime.includes(':') && event.endTime.includes(':') &&
                               event.startTime.trim() !== '' && event.endTime.trim() !== '';
            console.log(`Event ${event.title} time validation:`, hasValidTime, event.startTime, event.endTime);
            return hasValidTime;
        });
        
        console.log('Valid events after filtering:', validEvents);
        if (validEvents.length === 0) return [];
        
        // Convert events to include numeric time values for sorting and positioning
        const eventsWithTimes = validEvents.map(event => {
            const [startHours, startMinutes] = event.startTime.split(':').map(Number);
            const [endHours, endMinutes] = event.endTime.split(':').map(Number);
            
            return {
                ...event,
                startMinutes: startHours * 60 + startMinutes,
                endMinutes: endHours * 60 + endMinutes,
                top: this.getEventPosition(event.startTime),
                height: this.getEventHeight(event.startTime, event.endTime)
            };
        });
        
        // Sort events by start time, then by duration (longer events first)
        eventsWithTimes.sort((a, b) => {
            if (a.startMinutes !== b.startMinutes) {
                return a.startMinutes - b.startMinutes;
            }
            return (b.endMinutes - b.startMinutes) - (a.endMinutes - a.startMinutes);
        });
        
        // Use a simpler approach: process all events and calculate their column positions
        const processedEvents = [];
        const usedColumns = []; // Track which time slots are occupied in each column
        
        eventsWithTimes.forEach(event => {
            // Find the first available column for this event
            let columnIndex = 0;
            
            while (columnIndex < usedColumns.length) {
                const column = usedColumns[columnIndex];
                const hasConflict = column.some(slot => 
                    this.timePeriodsOverlap(
                        event.startMinutes, event.endMinutes,
                        slot.start, slot.end
                    )
                );
                
                if (!hasConflict) {
                    break;
                }
                columnIndex++;
            }
            
            // Create new column if needed
            if (columnIndex === usedColumns.length) {
                usedColumns.push([]);
            }
            
            // Add this event's time slot to the column
            usedColumns[columnIndex].push({
                start: event.startMinutes,
                end: event.endMinutes,
                event: event
            });
            
            // Store the event with its column info
            processedEvents.push({
                ...event,
                column: columnIndex
            });
        });
        
        // Calculate final positions
        const totalColumns = usedColumns.length;
        const eventWidth = totalColumns > 1 ? (96 / totalColumns) : 96;
        
        return processedEvents.map(event => ({
            event: event,
            left: 2 + (event.column * eventWidth),
            width: Math.max(eventWidth - 0.5, 15), // Minimum width for readability
            top: event.top,
            height: event.height,
            column: event.column
        }));
    }
    
    timePeriodsOverlap(start1, end1, start2, end2) {
        return start1 < end2 && start2 < end1;
    }

    eventsOverlap(event1, event2) {
        // Two events overlap if one starts before the other ends
        return (event1.startMinutes < event2.endMinutes && event2.startMinutes < event1.endMinutes);
    }

    getCategoryColor(category) {
        const colors = {
            'work': '#dc3545',
            'personal': '#28a745', 
            'health': '#17a2b8',
            'travel': '#ffc107',
            'other': '#6c757d'
        };
        return colors[category] || colors.other;
    }

    selectDate(dateString) {
        this.currentDate = new Date(dateString);
        this.renderDateNavigation();
        this.loadLocalCalendarEvents();
    }

    isMultiDayEvent(event) {
        const startDate = event.start_date || event.date;
        const endDate = event.end_date || event.date;
        return startDate !== endDate;
    }

    getEventDuration(event) {
        const startDate = new Date(event.start_date || event.date);
        const endDate = new Date(event.end_date || event.date);
        const diffTime = Math.abs(endDate - startDate);
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;
        return diffDays;
    }

    formatEventTitle(event, currentDate) {
        let title = event.title;
        
        if (this.isMultiDayEvent(event)) {
            const eventStart = new Date(event.start_date || event.date);
            const eventEnd = new Date(event.end_date || event.date);
            const currentDateObj = new Date(currentDate);
            
            // Add indicators for multi-day events
            if (currentDateObj.getTime() === eventStart.getTime()) {
                title += ' (Start)';
            } else if (currentDateObj.getTime() === eventEnd.getTime()) {
                title += ' (End)';
            } else {
                title += ' (Cont.)';
            }
        }
        
        return title;
    }

    editEvent(event) {
        this.openEventForm(event);
    }

    openEventForm(event = null) {
        const eventDetails = document.getElementById('eventDetails');
        const form = document.getElementById('eventForm');
        const deleteBtn = document.getElementById('deleteEventBtn');
        
        // Setup all day event toggle
        this.setupAllDayToggle();
        
        if (event) {
            // Editing existing event
            document.getElementById('eventTitle').value = event.title;
            
            // Handle both old format (date) and new format (start_date/end_date)
            const startDate = event.start_date || event.date;
            const endDate = event.end_date || event.date;
            
            document.getElementById('eventStartDate').value = startDate;
            document.getElementById('eventEndDate').value = endDate;
            
            // Check if it's an all day event (no start/end times)
            const isAllDay = !event.startTime || !event.endTime;
            document.getElementById('allDayEvent').checked = isAllDay;
            
            if (!isAllDay) {
                document.getElementById('eventStartTime').value = event.startTime;
                document.getElementById('eventEndTime').value = event.endTime;
            }
            
            document.getElementById('eventDescription').value = event.description || '';
            document.getElementById('eventCategory').value = event.category;
            deleteBtn.style.display = 'block';
            this.currentEditingEvent = event;
        } else {
            // Adding new event
            form.reset();
            const currentDateStr = this.currentDate.toISOString().split('T')[0];
            document.getElementById('eventStartDate').value = currentDateStr;
            document.getElementById('eventEndDate').value = currentDateStr;
            document.getElementById('allDayEvent').checked = false;
            deleteBtn.style.display = 'none';
            this.currentEditingEvent = null;
        }
        
        // Update time fields visibility
        this.toggleTimeFields();
        
        eventDetails.classList.add('open');
    }

    setupAllDayToggle() {
        const allDayCheckbox = document.getElementById('allDayEvent');
        if (allDayCheckbox && !allDayCheckbox.hasListener) {
            allDayCheckbox.addEventListener('change', () => {
                this.toggleTimeFields();
            });
            allDayCheckbox.hasListener = true;
        }
    }

    toggleTimeFields() {
        const allDayCheckbox = document.getElementById('allDayEvent');
        const timeGroup = document.getElementById('timeGroup');
        const startTimeInput = document.getElementById('eventStartTime');
        const endTimeInput = document.getElementById('eventEndTime');
        
        if (allDayCheckbox.checked) {
            timeGroup.style.display = 'none';
            startTimeInput.required = false;
            endTimeInput.required = false;
        } else {
            timeGroup.style.display = 'flex';
            startTimeInput.required = true;
            endTimeInput.required = true;
        }
    }

    closeEventForm() {
        document.getElementById('eventDetails').classList.remove('open');
        this.currentEditingEvent = null;
    }

    async saveEvent(e) {
        e.preventDefault();
        
        const startDate = document.getElementById('eventStartDate').value;
        const endDate = document.getElementById('eventEndDate').value;
        const isAllDay = document.getElementById('allDayEvent').checked;
        
        // Validate required fields
        if (!document.getElementById('eventTitle').value.trim()) {
            alert('Event title is required.');
            return;
        }
        
        if (!startDate) {
            alert('Start date is required.');
            return;
        }
        
        if (!endDate) {
            alert('End date is required.');
            return;
        }
        
        // Validate date range
        if (endDate < startDate) {
            alert('End date cannot be before start date.');
            return;
        }
        
        // Validate time fields for non-all-day events
        if (!isAllDay) {
            if (!document.getElementById('eventStartTime').value) {
                alert('Start time is required for non-all-day events.');
                return;
            }
            if (!document.getElementById('eventEndTime').value) {
                alert('End time is required for non-all-day events.');
                return;
            }
        }
        
        const eventData = {
            title: document.getElementById('eventTitle').value.trim(),
            start_date: startDate,
            end_date: endDate,
            startTime: isAllDay ? '' : document.getElementById('eventStartTime').value,
            endTime: isAllDay ? '' : document.getElementById('eventEndTime').value,
            description: document.getElementById('eventDescription').value,
            category: document.getElementById('eventCategory').value,
            all_day: isAllDay,
            // Keep legacy date field for backward compatibility
            date: startDate
        };
        
        try {
            if (this.currentEditingEvent) {
                // Update existing event
                const success = await this.updateLocalCalendarEvent(this.currentEditingEvent.id, eventData);
                if (success) {
                    await this.loadLocalCalendarEvents();
                } else {
                    alert('Failed to update event.');
                    return;
                }
            } else {
                // Create new event in local calendar
                const success = await this.createLocalCalendarEvent(eventData);
                if (success) {
                    await this.loadLocalCalendarEvents();
                } else {
                    alert('Failed to create event.');
                    return;
                }
            }
            
            this.renderCurrentView();
            this.closeEventForm();
        } catch (error) {
            console.error('Error saving event:', error);
            alert('Error saving event. Please try again.');
        }
    }

    editEvent(event) {
        this.openEventForm(event);
    }

    async deleteEvent() {
        if (this.currentEditingEvent && confirm('Are you sure you want to delete this event?')) {
            try {
                const success = await this.deleteLocalCalendarEvent(this.currentEditingEvent.id);
                if (success) {
                    await this.loadLocalCalendarEvents();
                    this.renderCurrentView();
                    this.closeEventForm();
                } else {
                    alert('Failed to delete event.');
                }
            } catch (error) {
                console.error('Error deleting event:', error);
                alert('Error deleting event. Please try again.');
            }
        }
    }

    // Local Calendar methods have replaced Google Calendar methods
    // Events are now stored locally in JSON file
}

// AI Chat functionality
class AIChat {
    constructor() {
        this.messages = [];
        this.currentModel = 'llama2';
        this.isProcessing = false;
        this.initializeChat();
    }

    initializeChat() {
        // Set welcome message timestamp
        const welcomeTime = document.getElementById('welcomeTime');
        if (welcomeTime) {
            welcomeTime.textContent = new Date().toLocaleTimeString();
        }

        // Initialize event listeners
        this.setupEventListeners();
        
        // Check Ollama status
        this.checkOllamaStatus();
        
        // Load available models
        this.loadAvailableModels();
    }

    setupEventListeners() {
        const chatInput = document.getElementById('chatInput');
        const sendBtn = document.getElementById('sendMessageBtn');
        const clearBtn = document.getElementById('clearChatBtn');
        const modelSelect = document.getElementById('modelSelect');

        if (chatInput) {
            chatInput.addEventListener('input', () => {
                this.handleInputChange();
            });

            chatInput.addEventListener('keydown', (e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    this.sendMessage();
                } else if (e.key === 'Enter' && e.shiftKey) {
                    // Allow line break
                    return;
                }
            });

            // Auto-resize textarea
            chatInput.addEventListener('input', () => {
                chatInput.style.height = 'auto';
                chatInput.style.height = Math.min(chatInput.scrollHeight, 120) + 'px';
            });
        }

        if (sendBtn) {
            sendBtn.addEventListener('click', () => {
                this.sendMessage();
            });
        }

        if (clearBtn) {
            clearBtn.addEventListener('click', () => {
                this.clearChat();
            });
        }

        if (modelSelect) {
            modelSelect.addEventListener('change', (e) => {
                this.currentModel = e.target.value;
                this.updateStatus(`Switched to ${e.target.value} model`);
            });
        }
    }

    handleInputChange() {
        const chatInput = document.getElementById('chatInput');
        const sendBtn = document.getElementById('sendMessageBtn');
        
        if (chatInput && sendBtn) {
            const hasText = chatInput.value.trim().length > 0;
            sendBtn.disabled = !hasText || this.isProcessing;
        }
    }

    async checkOllamaStatus() {
        try {
            const response = await fetch('/api/ollama/status');
            const status = await response.json();
            
            if (status.status === 'connected') {
                this.updateStatus('Connected to Ollama', 'connected');
            } else {
                this.updateStatus('Ollama not available', 'disconnected');
            }
        } catch (error) {
            console.error('Error checking Ollama status:', error);
            this.updateStatus('Connection error', 'error');
        }
    }

    async loadAvailableModels() {
        try {
            const response = await fetch('/api/ollama/models');
            const data = await response.json();
            
            const modelSelect = document.getElementById('modelSelect');
            if (modelSelect && data.models) {
                modelSelect.innerHTML = '';
                data.models.forEach(model => {
                    const option = document.createElement('option');
                    option.value = model;
                    option.textContent = model;
                    modelSelect.appendChild(option);
                });
                
                if (data.models.length > 0) {
                    this.currentModel = data.models[0];
                    modelSelect.value = this.currentModel;
                }
            }
        } catch (error) {
            console.error('Error loading models:', error);
        }
    }

    async sendMessage() {
        const chatInput = document.getElementById('chatInput');
        const message = chatInput.value.trim();
        
        if (!message || this.isProcessing) return;

        // Add user message to chat
        this.addMessage('user', message);
        
        // Clear input and disable send button
        chatInput.value = '';
        chatInput.style.height = 'auto';
        this.handleInputChange();
        
        // Set processing state
        this.isProcessing = true;
        this.updateStatus('Thinking...', 'processing');
        
        // Add typing indicator
        this.addTypingIndicator();

        try {
            const response = await fetch('/api/ollama/chat', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    message: message,
                    model: this.currentModel,
                    conversation_history: this.messages.slice(-10) // Send last 10 messages for context
                })
            });

            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }

            const data = await response.json();
            
            // Remove typing indicator
            this.removeTypingIndicator();
            
            // Add assistant response
            this.addMessage('assistant', data.response, data.timestamp);
            
        } catch (error) {
            console.error('Error sending message:', error);
            this.removeTypingIndicator();
            
            let errorMessage = 'Sorry, I encountered an error processing your message.';
            
            if (error.message.includes('503') || error.message.includes('Cannot connect')) {
                errorMessage = 'Cannot connect to Ollama. Please make sure Ollama is installed and running.';
            } else if (error.message.includes('504') || error.message.includes('timeout')) {
                errorMessage = 'Request timeout. Ollama is taking too long to respond.';
            } else if (error.message.includes('500')) {
                errorMessage = 'Ollama server error. Please check if the selected model is available.';
            }
            
            this.addMessage('assistant', errorMessage, null, true);
        } finally {
            this.isProcessing = false;
            this.updateStatus('Ready', 'connected');
            this.handleInputChange();
        }
    }

    addMessage(role, content, timestamp = null, isError = false) {
        const messagesContainer = document.getElementById('chatMessages');
        const messageDiv = document.createElement('div');
        
        messageDiv.className = `message ${role}-message${isError ? ' error-message' : ''}`;
        
        const avatarIcon = role === 'user' ? 'fa-user' : 'fa-robot';
        const messageTime = timestamp ? new Date(timestamp).toLocaleTimeString() : new Date().toLocaleTimeString();
        
        messageDiv.innerHTML = `
            <div class="message-avatar">
                <i class="fas ${avatarIcon}"></i>
            </div>
            <div class="message-content">
                <div class="message-text">${this.formatMessage(content)}</div>
                <div class="message-time">${messageTime}</div>
            </div>
        `;
        
        messagesContainer.appendChild(messageDiv);
        messagesContainer.scrollTop = messagesContainer.scrollHeight;
        
        // Store message in history (except error messages)
        if (!isError) {
            this.messages.push({
                role: role,
                content: content,
                timestamp: timestamp || new Date().toISOString()
            });
        }
    }

    addTypingIndicator() {
        const messagesContainer = document.getElementById('chatMessages');
        const typingDiv = document.createElement('div');
        
        typingDiv.className = 'message assistant-message typing-indicator';
        typingDiv.id = 'typingIndicator';
        
        typingDiv.innerHTML = `
            <div class="message-avatar">
                <i class="fas fa-robot"></i>
            </div>
            <div class="message-content">
                <div class="message-text">
                    <div class="typing-animation">
                        <span></span>
                        <span></span>
                        <span></span>
                    </div>
                </div>
            </div>
        `;
        
        messagesContainer.appendChild(typingDiv);
        messagesContainer.scrollTop = messagesContainer.scrollHeight;
    }

    removeTypingIndicator() {
        const typingIndicator = document.getElementById('typingIndicator');
        if (typingIndicator) {
            typingIndicator.remove();
        }
    }

    formatMessage(content) {
        // Basic formatting for code blocks and line breaks
        return content
            .replace(/\n/g, '<br>')
            .replace(/`([^`]+)`/g, '<code>$1</code>')
            .replace(/```([\\s\\S]*?)```/g, '<pre><code>$1</code></pre>');
    }

    clearChat() {
        const messagesContainer = document.getElementById('chatMessages');
        // Keep only the welcome message
        const welcomeMessage = messagesContainer.querySelector('.message.assistant-message');
        messagesContainer.innerHTML = '';
        if (welcomeMessage) {
            messagesContainer.appendChild(welcomeMessage);
        }
        
        this.messages = [];
        this.updateStatus('Chat cleared', 'connected');
    }

    updateStatus(text, type = 'ready') {
        const statusText = document.getElementById('statusText');
        const statusIndicator = document.getElementById('statusIndicator');
        
        if (statusText) {
            statusText.textContent = text;
        }
        
        if (statusIndicator) {
            statusIndicator.className = `status-indicator ${type}`;
        }
    }
}

// Tab switching function
function openTab(evt, tabName) {
    const tabcontent = document.getElementsByClassName("tab-content");
    for (let i = 0; i < tabcontent.length; i++) {
        tabcontent[i].classList.remove("active");
    }
    
    const tablinks = document.getElementsByClassName("tab-button");
    for (let i = 0; i < tablinks.length; i++) {
        tablinks[i].classList.remove("active");
    }
    
    document.getElementById(tabName).classList.add("active");
    evt.currentTarget.classList.add("active");
    
    // Initialize AI chat when tab is opened
    if (tabName === 'aiTab' && !window.aiChat) {
        window.aiChat = new AIChat();
    }
}

// Initialize dashboard when page loads
let dashboard;
document.addEventListener('DOMContentLoaded', function() {
    dashboard = new SystemDashboard();
});