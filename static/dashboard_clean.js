// System Dashboard JavaScript - Clean Version (Week View Removed)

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
        this.loadInitialData();
    }

    setupEventListeners() {
        // File Explorer
        document.getElementById('refreshBtn').addEventListener('click', () => this.loadFileExplorer());
        document.getElementById('pathInput').addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.goToPath();
        });

        // View buttons
        document.getElementById('dayViewBtn').addEventListener('click', () => this.switchView('day'));
        // Week view button disabled - functionality removed
        document.getElementById('weekViewBtn').addEventListener('click', () => {
            alert('Week view has been removed');
        });
        document.getElementById('monthViewBtn').addEventListener('click', () => this.switchView('month'));

        // Navigation
        document.getElementById('prevBtn').addEventListener('click', () => this.navigatePrevious());
        document.getElementById('nextBtn').addEventListener('click', () => this.navigateNext());
        document.getElementById('todayBtn').addEventListener('click', () => this.goToToday());
    }

    // Calendar functionality
    currentView = 'day';
    currentDate = new Date();
    events = [];

    switchView(view) {
        console.log('=== SWITCHING TO', view.toUpperCase(), 'VIEW ===');
        console.log('Previous view:', this.currentView);
        console.log('Current events loaded:', this.events.length);

        this.currentView = view;
        this.updateViewButtons();
        this.updateCurrentDateDisplay();
        
        console.log('About to call loadLocalCalendarEvents for', view, 'view');
        this.loadLocalCalendarEvents();
    }

    updateViewButtons() {
        document.querySelectorAll('.view-btn').forEach(btn => btn.classList.remove('active'));
        switch(this.currentView) {
            case 'day':
                document.getElementById('dayViewBtn').classList.add('active');
                break;
            case 'month':
                document.getElementById('monthViewBtn').classList.add('active');
                break;
        }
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

    async loadLocalCalendarEvents() {
        console.log('=== LOADING EVENTS ===');
        console.log('Current view:', this.currentView);
        console.log('Current date:', this.currentDate.toISOString().split('T')[0]);
        
        try {
            let startDate, endDate;
            
            if (this.currentView === 'day') {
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

    updateCurrentDateDisplay() {
        const dateDisplay = document.getElementById('currentDate');
        if (!dateDisplay) return;
        
        let displayText;
        switch (this.currentView) {
            case 'day':
                displayText = this.currentDate.toLocaleDateString('en-US', {
                    weekday: 'long', 
                    year: 'numeric', 
                    month: 'long', 
                    day: 'numeric'
                });
                break;
            case 'month':
                displayText = this.currentDate.toLocaleDateString('en-US', {
                    year: 'numeric', 
                    month: 'long'
                });
                break;
        }
        dateDisplay.textContent = displayText;
    }

    renderCurrentView() {
        // Remove existing time indicators
        const existingIndicators = document.querySelectorAll('.week-current-time');
        existingIndicators.forEach(indicator => indicator.remove());
        
        console.log('=== renderCurrentView called for:', this.currentView, '===');
        console.log('Events available for rendering:', this.events.length);
        
        switch(this.currentView) {
            case 'day':
                console.log('Calling renderDayView()');
                this.renderDayView();
                break;
            case 'month':
                console.log('Calling renderMonthView()');
                this.renderMonthView();
                break;
        }
        
        console.log('=== renderCurrentView completed ===');
    }

    renderDayView() {
        console.log('=== DAY VIEW DEBUG ===');
        console.log('Day view current date:', this.currentDate.toISOString().split('T')[0]);
        console.log('Day view all events:', this.events);
        
        const dayCalendar = document.getElementById('dayCalendar');
        const dayEvents = this.getEventsForDate(this.currentDate);
        
        console.log('Day view events for current date:', dayEvents);
        
        let dayHTML = `
            <div class="day-container">
                <div class="day-header">
                    <h3>${this.currentDate.toLocaleDateString('en-US', { 
                        weekday: 'long', 
                        month: 'long', 
                        day: 'numeric', 
                        year: 'numeric' 
                    })}</h3>
                </div>
                <div class="day-events">
        `;
        
        if (dayEvents.length === 0) {
            dayHTML += '<p class="no-events">No events for this day</p>';
        } else {
            dayEvents.forEach(event => {
                const categoryColor = this.getCategoryColor(event.category);
                dayHTML += `
                    <div class="day-event" style="border-left: 4px solid ${categoryColor};" 
                         onclick="dashboard.editEvent(${JSON.stringify(event).replace(/"/g, '&quot;')})">
                        <div class="event-title">${event.title}</div>
                        <div class="event-time">
                            ${event.all_day ? 'All Day' : `${event.startTime} - ${event.endTime}`}
                        </div>
                        <div class="event-description">${event.description || ''}</div>
                    </div>
                `;
            });
        }
        
        dayHTML += `
                </div>
            </div>
        `;
        
        dayCalendar.innerHTML = dayHTML;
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
            for (let day = 0; day < 7; day++) {
                const cellDate = new Date(startDate);
                cellDate.setDate(startDate.getDate() + (week * 7) + day);
                
                const isCurrentMonth = cellDate.getMonth() === currentDate.getMonth();
                const isToday = cellDate.toDateString() === new Date().toDateString();
                const dayEvents = this.getEventsForDate(cellDate);
                
                let cellClass = 'month-day';
                if (!isCurrentMonth) cellClass += ' other-month';
                if (isToday) cellClass += ' today';
                
                monthHTML += `
                    <div class="${cellClass}" data-date="${cellDate.toISOString().split('T')[0]}">
                        <div class="day-number">${cellDate.getDate()}</div>
                        <div class="day-events">
                `;
                
                dayEvents.slice(0, 3).forEach(event => {
                    const categoryColor = this.getCategoryColor(event.category);
                    monthHTML += `
                        <div class="month-event" style="background-color: ${categoryColor};" 
                             onclick="dashboard.editEvent(${JSON.stringify(event).replace(/"/g, '&quot;')})">
                            ${event.title}
                        </div>
                    `;
                });
                
                if (dayEvents.length > 3) {
                    monthHTML += `<div class="more-events">+${dayEvents.length - 3} more</div>`;
                }
                
                monthHTML += `
                        </div>
                    </div>
                `;
            }
        }
        
        monthHTML += `
                </div>
            </div>
        `;
        
        monthCalendar.innerHTML = monthHTML;
    }

    getEventsForDate(date) {
        const dateString = date.toISOString().split('T')[0];
        
        const filteredEvents = this.events.filter(event => {
            // Handle both old format (date) and new format (start_date/end_date)
            const eventStartDate = event.start_date || event.date;
            const eventEndDate = event.end_date || event.date;
            
            // Check if the given date falls within the event's date range
            const isInRange = eventStartDate && eventEndDate && 
                   dateString >= eventStartDate && 
                   dateString <= eventEndDate;
                   
            return isInRange;
        });
        
        return filteredEvents;
    }

    getCategoryColor(category) {
        const colors = {
            work: '#3498db',
            personal: '#e74c3c',
            health: '#2ecc71',
            social: '#f39c12',
            education: '#9b59b6',
            travel: '#1abc9c',
            finance: '#34495e',
            other: '#95a5a6'
        };
        return colors[category] || colors.other;
    }

    // Event management
    editEvent(event) {
        this.openEventForm(event);
    }

    openEventForm(event = null) {
        const modal = document.getElementById('eventModal');
        const form = document.getElementById('eventForm');
        
        if (event) {
            // Edit mode
            document.getElementById('eventId').value = event.id;
            document.getElementById('eventTitle').value = event.title;
            document.getElementById('eventDescription').value = event.description || '';
            document.getElementById('eventCategory').value = event.category;
            document.getElementById('eventDate').value = event.start_date || event.date;
            document.getElementById('eventEndDate').value = event.end_date || event.date;
            document.getElementById('allDay').checked = event.all_day || false;
            document.getElementById('eventStartTime').value = event.startTime || '';
            document.getElementById('eventEndTime').value = event.endTime || '';
            
            this.toggleTimeFields();
        } else {
            // Create mode
            form.reset();
            document.getElementById('eventId').value = '';
            const today = this.currentDate.toISOString().split('T')[0];
            document.getElementById('eventDate').value = today;
            document.getElementById('eventEndDate').value = today;
        }
        
        this.setupAllDayToggle();
        modal.style.display = 'block';
    }

    setupAllDayToggle() {
        const allDayCheckbox = document.getElementById('allDay');
        allDayCheckbox.addEventListener('change', () => this.toggleTimeFields());
        this.toggleTimeFields(); // Initial state
    }

    toggleTimeFields() {
        const allDayCheckbox = document.getElementById('allDay');
        const timeFields = document.querySelectorAll('.time-field');
        
        if (allDayCheckbox.checked) {
            timeFields.forEach(field => {
                field.style.display = 'none';
                const input = field.querySelector('input');
                if (input) input.required = false;
            });
        } else {
            timeFields.forEach(field => {
                field.style.display = 'block';
                const input = field.querySelector('input');
                if (input) input.required = true;
            });
        }
    }

    closeEventForm() {
        document.getElementById('eventModal').style.display = 'none';
    }

    async saveEvent(e) {
        e.preventDefault();
        
        const formData = new FormData(e.target);
        const eventData = {
            title: formData.get('title'),
            description: formData.get('description'),
            category: formData.get('category'),
            start_date: formData.get('start_date'),
            end_date: formData.get('end_date'),
            all_day: formData.get('all_day') === 'on',
            startTime: formData.get('startTime') || '',
            endTime: formData.get('endTime') || ''
        };
        
        // Validation
        if (!eventData.title) {
            alert('Please enter an event title');
            return;
        }
        
        if (!eventData.all_day && (!eventData.startTime || !eventData.endTime)) {
            alert('Please enter start and end times for non-all-day events');
            return;
        }
        
        try {
            const eventId = formData.get('eventId');
            
            if (eventId) {
                // Update existing event
                eventData.id = eventId;
                const response = await fetch(`/api/calendar/events/${eventId}`, {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(eventData)
                });
                
                if (response.ok) {
                    await this.loadLocalCalendarEvents();
                    this.closeEventForm();
                    this.updateCalendarStatus('Event updated successfully', 'success');
                } else {
                    const error = await response.json();
                    this.updateCalendarStatus(error.detail || 'Failed to update event', 'error');
                }
            } else {
                // Create new event
                const response = await fetch('/api/calendar/events', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(eventData)
                });
                
                if (response.ok) {
                    await this.loadLocalCalendarEvents();
                    this.closeEventForm();
                    this.updateCalendarStatus('Event created successfully', 'success');
                } else {
                    const error = await response.json();
                    this.updateCalendarStatus(error.detail || 'Failed to create event', 'error');
                }
            }
        } catch (error) {
            console.error('Error saving event:', error);
            this.updateCalendarStatus('Error saving event', 'error');
        }
    }

    async deleteEvent() {
        const eventId = document.getElementById('eventId').value;
        if (!eventId) return;
        
        if (!confirm('Are you sure you want to delete this event?')) return;
        
        try {
            const response = await fetch(`/api/calendar/events/${eventId}`, {
                method: 'DELETE'
            });
            
            if (response.ok) {
                await this.loadLocalCalendarEvents();
                this.closeEventForm();
                this.updateCalendarStatus('Event deleted successfully', 'success');
            } else {
                const error = await response.json();
                this.updateCalendarStatus(error.detail || 'Failed to delete event', 'error');
            }
        } catch (error) {
            console.error('Error deleting event:', error);
            this.updateCalendarStatus('Error deleting event', 'error');
        }
    }

    updateCalendarStatus(message, type) {
        console.log(`Calendar status [${type}]: ${message}`);
    }

    // File explorer functionality (preserved from original)
    async loadInitialData() {
        try {
            await Promise.all([
                this.loadSystemInfo(),
                this.loadFileExplorer(),
                this.loadCalendarStatus(),
                this.loadLocalCalendarEvents()
            ]);
        } catch (error) {
            console.error('Error loading initial data:', error);
        }
    }

    async loadSystemInfo() {
        try {
            const response = await fetch('/api/system/all');
            const data = await response.json();
            this.updateSystemInfo(data);
        } catch (error) {
            console.error('Error loading system info:', error);
        }
    }

    updateSystemInfo(data) {
        // Update system information display
        console.log('System info loaded:', data);
    }

    async loadFileExplorer(path = null) {
        try {
            const targetPath = path || this.currentPath;
            console.log('Requesting URL:', `/api/files/browse?calculate_sizes=true&path=${encodeURIComponent(targetPath)}`);
            
            const response = await fetch(`/api/files/browse?calculate_sizes=true&path=${encodeURIComponent(targetPath)}`);
            console.log('Received data:', await response.clone().json());
            
            const data = await response.json();
            this.currentPath = data.current_path;
            this.currentItems = data.items;
            this.updateFileExplorer(data);
            
            if (data.sizes_calculated) {
                console.log('Folder sizes calculated');
            }
        } catch (error) {
            console.error('Error loading file explorer:', error);
        }
    }

    updateFileExplorer(data) {
        // Update file explorer display
        console.log('File explorer updated with', data.items.length, 'items');
    }

    async loadCalendarStatus() {
        try {
            const response = await fetch('/api/calendar/status');
            const data = await response.json();
            console.log('Calendar status:', data);
        } catch (error) {
            console.error('Error loading calendar status:', error);
        }
    }

    // Utility methods
    goToPath() {
        const path = document.getElementById('pathInput').value;
        this.loadFileExplorer(path);
    }
}

// Initialize dashboard when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.dashboard = new SystemDashboard();
});