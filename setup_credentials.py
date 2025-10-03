#!/usr/bin/env python3
"""
Google Calendar Credentials Setup Helper
"""

import json
import os
from pathlib import Path

def validate_credentials():
    """Validate the Google Calendar credentials file"""
    creds_path = Path("google_calendar_credentials.json")
    
    if not creds_path.exists():
        print("❌ Credentials file not found!")
        print(f"Expected: {creds_path.absolute()}")
        return False
    
    try:
        with open(creds_path, 'r') as f:
            creds = json.load(f)
        
        web = creds.get('web', {})
        
        # Check required fields
        required_fields = ['client_id', 'client_secret', 'project_id']
        missing_fields = []
        
        for field in required_fields:
            value = web.get(field, '')
            if not value or value.startswith('your-'):
                missing_fields.append(field)
        
        if missing_fields:
            print("❌ Missing or template values found:")
            for field in missing_fields:
                print(f"   - {field}: {web.get(field, 'not found')}")
            print("\n📝 Please update with your real Google Cloud Console values")
            return False
        
        # Check redirect URIs
        redirect_uris = web.get('redirect_uris', [])
        expected_uris = [
            "http://localhost:8000/auth/callback",
            "http://127.0.0.1:8000/auth/callback"
        ]
        
        if not any(uri in redirect_uris for uri in expected_uris):
            print("⚠️  Warning: Expected redirect URIs not found")
            print("Expected at least one of:", expected_uris)
            print("Found:", redirect_uris)
        
        print("✅ Credentials file looks valid!")
        print(f"   Project ID: {web.get('project_id')}")
        print(f"   Client ID: {web.get('client_id')[:20]}...")
        return True
        
    except json.JSONDecodeError as e:
        print(f"❌ Invalid JSON format: {e}")
        return False
    except Exception as e:
        print(f"❌ Error reading credentials: {e}")
        return False

def setup_instructions():
    """Print setup instructions"""
    print("\n🔧 Google Calendar Setup Instructions:")
    print("1. Go to: https://console.cloud.google.com/")
    print("2. Create/select a project")
    print("3. Enable Google Calendar API")
    print("4. Create OAuth 2.0 credentials (Web application)")
    print("5. Add redirect URIs:")
    print("   - http://localhost:8000/auth/callback")
    print("   - http://127.0.0.1:8000/auth/callback")
    print("6. Download the JSON file")
    print("7. Replace google_calendar_credentials.json with your file")
    print("\n📍 Current working directory:", os.getcwd())

if __name__ == "__main__":
    print("🔑 Google Calendar Credentials Validator\n")
    
    if validate_credentials():
        print("\n🎉 Your credentials are ready!")
        print("You can now test the Google Calendar integration at:")
        print("   http://127.0.0.1:8000")
    else:
        setup_instructions()