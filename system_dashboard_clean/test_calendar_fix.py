import asyncio
from agents.simple_workflow import process_agent_request

async def test_calendar_fix():
    print('Testing calendar time parsing fix...')
    
    # Test creating an event with PM time
    result = await process_agent_request('Schedule a client call tomorrow at 2 PM')
    print(f'Event creation success: {result["success"]}')
    if result['success']:
        print('✅ Calendar agent working correctly')
    else:
        print('❌ Error occurred')
    
    # Test viewing events
    result2 = await process_agent_request('Show me tomorrow events')
    print(f'Event viewing success: {result2["success"]}')

if __name__ == "__main__":
    asyncio.run(test_calendar_fix())