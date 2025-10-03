"""
Local Calendar API - Alternative to Google Calendar
Simple file-based calendar system that works without external APIs
"""

from fastapi import APIRouter, HTTPException
from typing import Optional
import json
from datetime import datetime, timedelta
from pathlib import Path
import uuid

router = APIRouter()

# Calendar data storage
CALENDAR_DATA_FILE = "local_calendar_data.json"

class LocalCalendarService:
    def __init__(self):
        self.data_file = Path(CALENDAR_DATA_FILE)
        self.ensure_data_file_exists()
    
    def ensure_data_file_exists(self):
        """Create the calendar data file if it doesn't exist"""
        if not self.data_file.exists():
            initial_data = {
                "events": [],
                "last_updated": datetime.now().isoformat()
            }
            self.save_data(initial_data)
    
    def load_data(self):
        """Load calendar data from file"""
        try:
            with open(self.data_file, 'r') as f:
                return json.load(f)
        except (FileNotFoundError, json.JSONDecodeError):
            return {"events": [], "last_updated": datetime.now().isoformat()}
    
    def save_data(self, data):
        """Save calendar data to file"""
        data["last_updated"] = datetime.now().isoformat()
        with open(self.data_file, 'w') as f:
            json.dump(data, f, indent=2)
    
    def get_events(self, start_date: Optional[str] = None, end_date: Optional[str] = None):
        """Get events, optionally filtered by date range"""
        data = self.load_data()
        events = data.get("events", [])
        
        if start_date and end_date:
            filtered_events = []
            for event in events:
                # Handle both old single-date events and new multi-day events
                event_start = event.get("start_date", event.get("date", ""))
                event_end = event.get("end_date", event.get("date", ""))
                
                # Check if event overlaps with the requested date range
                if event_start and event_end:
                    # Event overlaps if: event_start <= end_date AND event_end >= start_date
                    if event_start <= end_date and event_end >= start_date:
                        filtered_events.append(event)
                elif event_start:  # Fallback for single-date events
                    if start_date <= event_start <= end_date:
                        filtered_events.append(event)
            return filtered_events
        
        return events
    
    def create_event(self, event_data):
        """Create a new calendar event"""
        data = self.load_data()
        
        # Generate unique ID
        event_id = str(uuid.uuid4())
        
        # Handle both old format (date) and new format (start_date/end_date)
        start_date = event_data.get("start_date", event_data.get("date", ""))
        end_date = event_data.get("end_date", event_data.get("date", ""))
        
        # Create event object
        event = {
            "id": event_id,
            "title": event_data.get("title", ""),
            "start_date": start_date,
            "end_date": end_date,
            "startTime": event_data.get("startTime", ""),
            "endTime": event_data.get("endTime", ""),
            "description": event_data.get("description", ""),
            "category": event_data.get("category", "personal"),
            "all_day": event_data.get("all_day", False),
            "created": datetime.now().isoformat(),
            "updated": datetime.now().isoformat(),
            # Keep legacy date field for backward compatibility
            "date": start_date
        }
        
        data["events"].append(event)
        self.save_data(data)
        return event
    
    def update_event(self, event_id: str, event_data):
        """Update an existing event"""
        data = self.load_data()
        events = data.get("events", [])
        
        for i, event in enumerate(events):
            if event.get("id") == event_id:
                # Handle both old format (date) and new format (start_date/end_date)
                start_date = event_data.get("start_date", event_data.get("date", event.get("start_date", event.get("date"))))
                end_date = event_data.get("end_date", event_data.get("date", event.get("end_date", event.get("date"))))
                
                # Update fields
                event.update({
                    "title": event_data.get("title", event.get("title")),
                    "start_date": start_date,
                    "end_date": end_date,
                    "startTime": event_data.get("startTime", event.get("startTime")),
                    "endTime": event_data.get("endTime", event.get("endTime")),
                    "description": event_data.get("description", event.get("description")),
                    "category": event_data.get("category", event.get("category")),
                    "all_day": event_data.get("all_day", event.get("all_day", False)),
                    "updated": datetime.now().isoformat(),
                    # Keep legacy date field for backward compatibility
                    "date": start_date
                })
                events[i] = event
                data["events"] = events
                self.save_data(data)
                return event
        
        raise HTTPException(status_code=404, detail="Event not found")
    
    def delete_event(self, event_id: str):
        """Delete an event"""
        data = self.load_data()
        events = data.get("events", [])
        
        original_count = len(events)
        events = [event for event in events if event.get("id") != event_id]
        
        if len(events) == original_count:
            raise HTTPException(status_code=404, detail="Event not found")
        
        data["events"] = events
        self.save_data(data)
        return {"message": "Event deleted successfully"}

# Initialize service
calendar_service = LocalCalendarService()

@router.get("/status")
async def get_calendar_status():
    """Get calendar connection status"""
    return {
        "connected": True,
        "provider": "Local Calendar",
        "message": "Local calendar is ready to use"
    }

@router.get("/events")
async def get_events(start_date: Optional[str] = None, end_date: Optional[str] = None):
    """Get calendar events"""
    try:
        events = calendar_service.get_events(start_date, end_date)
        return {"events": events, "count": len(events)}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/events")
async def create_event(event_data: dict):
    """Create a new calendar event"""
    try:
        # Validate required fields
        if not event_data.get("title"):
            raise HTTPException(status_code=400, detail="Missing required field: title")
        
        # Check for date fields - either start_date/end_date or legacy date field
        if not event_data.get("start_date") and not event_data.get("date"):
            raise HTTPException(status_code=400, detail="Missing required field: start_date or date")
        
        # If not all-day event, require time fields
        if not event_data.get("all_day", False):
            if not event_data.get("startTime"):
                raise HTTPException(status_code=400, detail="Missing required field: startTime (required for non-all-day events)")
            if not event_data.get("endTime"):
                raise HTTPException(status_code=400, detail="Missing required field: endTime (required for non-all-day events)")
        
        event = calendar_service.create_event(event_data)
        return {"event": event, "message": "Event created successfully"}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.put("/events/{event_id}")
async def update_event(event_id: str, event_data: dict):
    """Update an existing event"""
    try:
        event = calendar_service.update_event(event_id, event_data)
        return {"event": event, "message": "Event updated successfully"}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.delete("/events/{event_id}")
async def delete_event(event_id: str):
    """Delete an event"""
    try:
        result = calendar_service.delete_event(event_id)
        return result
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/events/today")
async def get_today_events():
    """Get today's events"""
    today = datetime.now().strftime("%Y-%m-%d")
    events = calendar_service.get_events(today, today)
    return {"events": events, "date": today, "count": len(events)}

@router.get("/events/week")
async def get_week_events():
    """Get this week's events"""
    today = datetime.now()
    start_of_week = today - timedelta(days=today.weekday())
    end_of_week = start_of_week + timedelta(days=6)
    
    start_date = start_of_week.strftime("%Y-%m-%d")
    end_date = end_of_week.strftime("%Y-%m-%d")
    
    events = calendar_service.get_events(start_date, end_date)
    return {
        "events": events, 
        "start_date": start_date, 
        "end_date": end_date,
        "count": len(events)
    }