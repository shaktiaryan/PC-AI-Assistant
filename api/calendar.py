"""
Google Calendar API integration for the System Dashboard
"""

from fastapi import APIRouter, HTTPException, Depends
from fastapi.security import HTTPBearer
from google.oauth2.credentials import Credentials
from googleapiclient.discovery import build
from google.auth.transport.requests import Request
from google_auth_oauthlib.flow import Flow
import os
import json
from datetime import datetime, timedelta
from typing import List, Optional
import logging

logger = logging.getLogger(__name__)

router = APIRouter()
security = HTTPBearer()

# Google Calendar API configuration
SCOPES = ['https://www.googleapis.com/auth/calendar.readonly', 
          'https://www.googleapis.com/auth/calendar.events']
CLIENT_SECRET_FILE = 'google_calendar_credentials.json'  # You'll need to download this from Google Cloud Console
REDIRECT_URI = 'http://localhost:8000/auth/callback'

class CalendarService:
    def __init__(self):
        self.credentials = None
        self.service = None
    
    def get_auth_url(self):
        """Generate Google OAuth URL for calendar access"""
        try:
            flow = Flow.from_client_secrets_file(
                CLIENT_SECRET_FILE,
                scopes=SCOPES,
                redirect_uri=REDIRECT_URI
            )
            
            auth_url, _ = flow.authorization_url(
                access_type='offline',
                include_granted_scopes='true'
            )
            
            return auth_url
        except Exception as e:
            logger.error(f"Error generating auth URL: {e}")
            raise HTTPException(status_code=500, detail="Failed to generate auth URL")
    
    def exchange_code_for_token(self, code: str):
        """Exchange authorization code for access token"""
        try:
            flow = Flow.from_client_secrets_file(
                CLIENT_SECRET_FILE,
                scopes=SCOPES,
                redirect_uri=REDIRECT_URI
            )
            
            flow.fetch_token(code=code)
            self.credentials = flow.credentials
            
            # Save credentials for future use
            self.save_credentials()
            
            return {"status": "success", "message": "Calendar connected successfully"}
        except Exception as e:
            logger.error(f"Error exchanging code for token: {e}")
            raise HTTPException(status_code=400, detail="Failed to connect to Google Calendar")
    
    def save_credentials(self):
        """Save credentials to file"""
        if self.credentials:
            creds_data = {
                'token': self.credentials.token,
                'refresh_token': self.credentials.refresh_token,
                'token_uri': self.credentials.token_uri,
                'client_id': self.credentials.client_id,
                'client_secret': self.credentials.client_secret,
                'scopes': self.credentials.scopes
            }
            
            with open('token.json', 'w') as token_file:
                json.dump(creds_data, token_file)
    
    def load_credentials(self):
        """Load saved credentials"""
        try:
            if os.path.exists('token.json'):
                with open('token.json', 'r') as token_file:
                    creds_data = json.load(token_file)
                
                self.credentials = Credentials(
                    token=creds_data['token'],
                    refresh_token=creds_data['refresh_token'],
                    token_uri=creds_data['token_uri'],
                    client_id=creds_data['client_id'],
                    client_secret=creds_data['client_secret'],
                    scopes=creds_data['scopes']
                )
                
                # Refresh if expired
                if self.credentials.expired:
                    self.credentials.refresh(Request())
                    self.save_credentials()
                
                return True
        except Exception as e:
            logger.error(f"Error loading credentials: {e}")
        
        return False
    
    def get_service(self):
        """Get Google Calendar service"""
        if not self.credentials:
            if not self.load_credentials():
                raise HTTPException(status_code=401, detail="Not authenticated with Google Calendar")
        
        if not self.service:
            self.service = build('calendar', 'v3', credentials=self.credentials)
        
        return self.service
    
    def get_events(self, start_date: datetime, end_date: datetime, max_results: int = 100):
        """Fetch events from Google Calendar"""
        try:
            service = self.get_service()
            
            # Convert dates to RFC3339 format
            start_time = start_date.isoformat() + 'Z'
            end_time = end_date.isoformat() + 'Z'
            
            events_result = service.events().list(
                calendarId='primary',
                timeMin=start_time,
                timeMax=end_time,
                maxResults=max_results,
                singleEvents=True,
                orderBy='startTime'
            ).execute()
            
            events = events_result.get('items', [])
            
            # Format events for our frontend
            formatted_events = []
            for event in events:
                start = event['start'].get('dateTime', event['start'].get('date'))
                end = event['end'].get('dateTime', event['end'].get('date'))
                
                # Handle all-day events
                if 'T' not in start:
                    start_dt = datetime.fromisoformat(start)
                    end_dt = datetime.fromisoformat(end)
                    start_time = "00:00"
                    end_time = "23:59"
                    date = start
                else:
                    start_dt = datetime.fromisoformat(start.replace('Z', '+00:00'))
                    end_dt = datetime.fromisoformat(end.replace('Z', '+00:00'))
                    start_time = start_dt.strftime('%H:%M')
                    end_time = end_dt.strftime('%H:%M')
                    date = start_dt.strftime('%Y-%m-%d')
                
                formatted_event = {
                    'id': event['id'],
                    'title': event.get('summary', 'No Title'),
                    'description': event.get('description', ''),
                    'date': date,
                    'startTime': start_time,
                    'endTime': end_time,
                    'category': 'google_calendar',
                    'location': event.get('location', ''),
                    'attendees': [attendee.get('email', '') for attendee in event.get('attendees', [])],
                    'created': event.get('created', ''),
                    'updated': event.get('updated', ''),
                    'htmlLink': event.get('htmlLink', ''),
                    'isGoogleEvent': True
                }
                
                formatted_events.append(formatted_event)
            
            return formatted_events
            
        except Exception as e:
            logger.error(f"Error fetching Google Calendar events: {e}")
            raise HTTPException(status_code=500, detail="Failed to fetch calendar events")
    
    def create_event(self, event_data: dict):
        """Create a new event in Google Calendar"""
        try:
            service = self.get_service()
            
            # Format event for Google Calendar API
            start_datetime = f"{event_data['date']}T{event_data['startTime']}:00"
            end_datetime = f"{event_data['date']}T{event_data['endTime']}:00"
            
            google_event = {
                'summary': event_data['title'],
                'description': event_data.get('description', ''),
                'start': {
                    'dateTime': start_datetime,
                    'timeZone': 'UTC',
                },
                'end': {
                    'dateTime': end_datetime,
                    'timeZone': 'UTC',
                },
            }
            
            event = service.events().insert(calendarId='primary', body=google_event).execute()
            
            return {
                'id': event['id'],
                'htmlLink': event.get('htmlLink', ''),
                'status': 'created'
            }
            
        except Exception as e:
            logger.error(f"Error creating Google Calendar event: {e}")
            raise HTTPException(status_code=500, detail="Failed to create calendar event")

# Initialize calendar service
calendar_service = CalendarService()

@router.get("/auth/url")
async def get_auth_url():
    """Get Google Calendar authentication URL"""
    try:
        auth_url = calendar_service.get_auth_url()
        return {"auth_url": auth_url}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/auth/callback")
async def auth_callback(code: str):
    """Handle Google Calendar authentication callback"""
    try:
        result = calendar_service.exchange_code_for_token(code)
        return result
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

@router.get("/auth/status")
async def auth_status():
    """Check Google Calendar authentication status"""
    try:
        has_credentials = calendar_service.load_credentials()
        return {"authenticated": has_credentials}
    except Exception as e:
        return {"authenticated": False, "error": str(e)}

@router.get("/events")
async def get_calendar_events(
    start_date: Optional[str] = None,
    end_date: Optional[str] = None,
    max_results: int = 100
):
    """Get events from Google Calendar"""
    try:
        # Default to current month if no dates provided
        if not start_date:
            start_date = datetime.now().replace(day=1).isoformat()
        else:
            start_date = datetime.fromisoformat(start_date).isoformat()
        
        if not end_date:
            next_month = datetime.now().replace(day=28) + timedelta(days=4)
            end_date = (next_month - timedelta(days=next_month.day)).isoformat()
        else:
            end_date = datetime.fromisoformat(end_date).isoformat()
        
        start_dt = datetime.fromisoformat(start_date)
        end_dt = datetime.fromisoformat(end_date)
        
        events = calendar_service.get_events(start_dt, end_dt, max_results)
        
        return {
            "events": events,
            "count": len(events),
            "start_date": start_date,
            "end_date": end_date
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/events")
async def create_calendar_event(event_data: dict):
    """Create a new event in Google Calendar"""
    try:
        result = calendar_service.create_event(event_data)
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/calendars")
async def get_calendars():
    """Get list of user's calendars"""
    try:
        service = calendar_service.get_service()
        calendars_result = service.calendarList().list().execute()
        calendars = calendars_result.get('items', [])
        
        formatted_calendars = []
        for calendar in calendars:
            formatted_calendars.append({
                'id': calendar['id'],
                'summary': calendar.get('summary', ''),
                'description': calendar.get('description', ''),
                'primary': calendar.get('primary', False),
                'accessRole': calendar.get('accessRole', ''),
                'backgroundColor': calendar.get('backgroundColor', '#3174ad')
            })
        
        return {"calendars": formatted_calendars}
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))