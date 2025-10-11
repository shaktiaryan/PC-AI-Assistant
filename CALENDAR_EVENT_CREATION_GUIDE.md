# Calendar Event Creation Guide

## Method 1: AI Agent Natural Language

### Example User Queries That Trigger Calendar Agent:
- "Schedule a meeting tomorrow at 2 PM"
- "Create an event for project review on Friday"
- "Add appointment with doctor on 2025-10-15 at 10:30 AM"
- "Schedule team standup every Monday at 9 AM"

### How It Works:
1. User types natural language request in AI chat
2. Agent detects calendar keywords: ['calendar', 'schedule', 'meeting', 'event', 'appointment']
3. Currently: Agent provides guidance (not direct creation)
4. Enhanced: Agent can parse and create events directly

## Method 2: Direct Calendar Tool Usage

```python
from agents.calendar_tools import CalendarTool

# Initialize calendar tool
calendar_tool = CalendarTool()

# Create a new event
result = calendar_tool._run(
    action="create",
    title="Team Meeting",
    start_date="2025-10-11",
    end_date="2025-10-11",
    start_time="14:00",
    end_time="15:00",
    description="Weekly team standup meeting",
    category="work",
    all_day=False
)

print(result)  # "Successfully created event: Team Meeting on 2025-10-11"
```

## Method 3: API Endpoint (HTTP)

```javascript
// Direct API call to create event
const eventData = {
    title: "Doctor Appointment",
    start_date: "2025-10-15",
    end_date: "2025-10-15",
    startTime: "10:30",
    endTime: "11:00",
    description: "Annual checkup",
    category: "personal",
    all_day: false
};

const response = await fetch('/api/calendar/events', {
    method: 'POST',
    headers: {
        'Content-Type': 'application/json'
    },
    body: JSON.stringify(eventData)
});

const result = await response.json();
console.log(result);
```

## Method 4: Enhanced Agent Implementation

To make the agent automatically create events from natural language, here's what needs to be enhanced:

### Current Implementation (simple_workflow.py):
```python
elif any(keyword in request_lower for keyword in ['calendar', 'schedule', 'meeting', 'event']):
    # Currently just provides information
    response = "📅 **Calendar Management Agent Active**\\n\\n"
    # Shows existing events but doesn't create new ones
```

### Enhanced Implementation:
```python
elif any(keyword in request_lower for keyword in ['calendar', 'schedule', 'meeting', 'event']):
    agent_used = "calendar"
    tools_used = ["calendar"]
    
    # Parse natural language for event creation
    if any(create_keyword in request_lower for create_keyword in ['schedule', 'create', 'add', 'book']):
        # Extract event details from natural language
        event_details = parse_event_from_text(user_request)
        
        if event_details:
            try:
                event = calendar_service.create_event(event_details)
                response = f"✅ **Event Created Successfully!**\\n\\n"
                response += f"**Title:** {event['title']}\\n"
                response += f"**Date:** {event['start_date']}\\n"
                response += f"**Time:** {event.get('startTime', 'All day')}\\n"
                response += f"**Category:** {event['category']}\\n"
            except Exception as e:
                response = f"❌ **Error creating event:** {str(e)}"
        else:
            response = "Please provide more details: title, date, and time for the event."
    else:
        # Show existing events (current behavior)
        # ... existing code
```

## Natural Language Parsing Function

```python
import re
from datetime import datetime, timedelta

def parse_event_from_text(text):
    """Parse event details from natural language"""
    
    # Extract title (words before "on" or "at" or "for")
    title_patterns = [
        r'schedule\s+(?:a\s+)?(.+?)(?:\s+on|\s+at|\s+for)',
        r'create\s+(?:an?\s+)?(?:event\s+)?(?:called\s+)?["\']?([^"\']+)["\']?',
        r'add\s+(?:an?\s+)?(.+?)(?:\s+on|\s+at)'
    ]
    
    title = None
    for pattern in title_patterns:
        match = re.search(pattern, text, re.IGNORECASE)
        if match:
            title = match.group(1).strip()
            break
    
    # Extract date
    date_patterns = [
        r'(?:on\s+)?(\d{4}-\d{2}-\d{2})',  # 2025-10-11
        r'(?:on\s+)?(tomorrow)',           # tomorrow
        r'(?:on\s+)?(today)',             # today
        r'(?:on\s+)?(monday|tuesday|wednesday|thursday|friday|saturday|sunday)',  # weekdays
    ]
    
    event_date = None
    for pattern in date_patterns:
        match = re.search(pattern, text, re.IGNORECASE)
        if match:
            date_str = match.group(1).lower()
            if date_str == 'today':
                event_date = datetime.now().strftime("%Y-%m-%d")
            elif date_str == 'tomorrow':
                event_date = (datetime.now() + timedelta(days=1)).strftime("%Y-%m-%d")
            elif date_str in ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday']:
                # Calculate next occurrence of this weekday
                event_date = get_next_weekday(date_str)
            else:
                event_date = date_str
            break
    
    # Extract time
    time_patterns = [
        r'(?:at\s+)?(\d{1,2}):(\d{2})\s*(am|pm)?',  # 2:30 PM
        r'(?:at\s+)?(\d{1,2})\s*(am|pm)',          # 2 PM
        r'from\s+(\d{1,2}):(\d{2})\s*(?:to\s+(\d{1,2}):(\d{2}))?'  # from 2:00 to 3:00
    ]
    
    start_time = None
    end_time = None
    for pattern in time_patterns:
        match = re.search(pattern, text, re.IGNORECASE)
        if match:
            if 'from' in pattern:
                start_time = f"{match.group(1).zfill(2)}:{match.group(2)}"
                if match.group(3) and match.group(4):
                    end_time = f"{match.group(3).zfill(2)}:{match.group(4)}"
            else:
                hour = int(match.group(1))
                minute = match.group(2) if len(match.groups()) > 1 and match.group(2) else "00"
                period = match.group(3) if len(match.groups()) > 2 else None
                
                if period and period.lower() == 'pm' and hour != 12:
                    hour += 12
                elif period and period.lower() == 'am' and hour == 12:
                    hour = 0
                
                start_time = f"{hour:02d}:{minute}"
                # Default 1-hour duration
                end_hour = (hour + 1) % 24
                end_time = f"{end_hour:02d}:{minute}"
            break
    
    if title and event_date:
        return {
            "title": title,
            "start_date": event_date,
            "end_date": event_date,
            "startTime": start_time or "",
            "endTime": end_time or "",
            "description": f"Created from: {text}",
            "category": "personal",
            "all_day": not start_time
        }
    
    return None

def get_next_weekday(weekday_name):
    """Get next occurrence of specified weekday"""
    weekdays = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday']
    target_weekday = weekdays.index(weekday_name.lower())
    
    today = datetime.now()
    days_ahead = target_weekday - today.weekday()
    if days_ahead <= 0:  # Target day already happened this week
        days_ahead += 7
    
    target_date = today + timedelta(days=days_ahead)
    return target_date.strftime("%Y-%m-%d")
```

## Example Usage Scenarios

### 1. Simple Meeting Schedule
**User Input:** "Schedule team meeting tomorrow at 2 PM"
**Agent Output:**
```
✅ Event Created Successfully!

Title: team meeting
Date: 2025-10-11
Time: 14:00 - 15:00
Category: personal
```

### 2. Doctor Appointment
**User Input:** "Create appointment with Dr. Smith on 2025-10-15 at 10:30 AM"
**Agent Output:**
```
✅ Event Created Successfully!

Title: appointment with Dr. Smith
Date: 2025-10-15
Time: 10:30 - 11:30
Category: personal
```

### 3. All-Day Event
**User Input:** "Add vacation day on Friday"
**Agent Output:**
```
✅ Event Created Successfully!

Title: vacation day
Date: 2025-10-11
Time: All day
Category: personal
```

## Testing the Implementation

1. **Start Dashboard:**
   ```bash
   cd system_dashboard
   python main.py
   ```

2. **Open Browser:** Go to `http://localhost:8000`

3. **Test AI Chat:** 
   - Click on "AI Assistant" tab
   - Type: "Schedule a meeting tomorrow at 2 PM"
   - Check if agent creates the event

4. **Verify in Calendar:**
   - Go to Schedule tab
   - Check if event appears in calendar view

## Current Limitations & Enhancements Needed

### Current State:
- ✅ Calendar agent recognizes calendar keywords
- ✅ Can view existing events
- ❌ Cannot create events from natural language (needs enhancement)

### To Enable Event Creation:
1. Add natural language parsing function to simple_workflow.py
2. Integrate event creation logic in calendar agent section
3. Test with various natural language inputs

Would you like me to implement the enhanced version that can actually create events from natural language?