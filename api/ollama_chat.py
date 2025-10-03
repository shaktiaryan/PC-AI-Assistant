#!/usr/bin/env python3
"""
Ollama Chat API - Interface with local Ollama for AI chat functionality
"""

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
import httpx
import json
from typing import List, Optional
import asyncio
from datetime import datetime

router = APIRouter()

# Pydantic models
class ChatMessage(BaseModel):
    role: str  # "user" or "assistant"
    content: str
    timestamp: Optional[str] = None

class ChatRequest(BaseModel):
    message: str
    model: str = "llama2"
    conversation_history: List[ChatMessage] = []

class ChatResponse(BaseModel):
    response: str
    model: str
    timestamp: str
    status: str

class OllamaService:
    def __init__(self):
        self.ollama_url = "http://localhost:11434"
        self.available_models = []
    
    async def check_ollama_status(self):
        """Check if Ollama is running and available"""
        try:
            async with httpx.AsyncClient(timeout=5.0) as client:
                response = await client.get(f"{self.ollama_url}/api/tags")
                if response.status_code == 200:
                    models_data = response.json()
                    self.available_models = [model["name"] for model in models_data.get("models", [])]
                    return {"status": "connected", "models": self.available_models}
                else:
                    return {"status": "error", "message": f"Ollama server returned status {response.status_code}"}
        except httpx.ConnectError:
            return {"status": "disconnected", "message": "Cannot connect to Ollama at http://localhost:11434. Please make sure Ollama is installed and running."}
        except httpx.TimeoutException:
            return {"status": "disconnected", "message": "Ollama connection timeout. Server may be starting up."}
        except Exception as e:
            return {"status": "disconnected", "message": f"Ollama connection error: {str(e)}"}
    
    async def send_message(self, message: str, model: str, conversation_history: List[ChatMessage] = None):
        """Send a message to Ollama and get response"""
        try:
            # Build conversation context
            context_messages = []
            if conversation_history:
                for msg in conversation_history[-10:]:  # Keep last 10 messages for context
                    context_messages.append(f"{msg.role}: {msg.content}")
            
            # Add current message
            context_messages.append(f"user: {message}")
            
            # Create the full prompt
            full_prompt = "\n".join(context_messages) + "\nassistant:"
            
            # Prepare the request to Ollama
            ollama_request = {
                "model": model,
                "prompt": full_prompt,
                "stream": False,
                "options": {
                    "temperature": 0.7,
                    "top_p": 0.9,
                    "top_k": 40
                }
            }
            
            async with httpx.AsyncClient(timeout=60.0) as client:
                response = await client.post(
                    f"{self.ollama_url}/api/generate",
                    json=ollama_request
                )
                
                if response.status_code == 200:
                    result = response.json()
                    return {
                        "response": result.get("response", "No response generated"),
                        "model": model,
                        "timestamp": datetime.now().isoformat(),
                        "status": "success"
                    }
                else:
                    raise HTTPException(status_code=500, detail=f"Ollama API error: {response.status_code}")
                    
        except httpx.ConnectError:
            raise HTTPException(status_code=503, detail="Cannot connect to Ollama. Please make sure Ollama is installed and running at http://localhost:11434")
        except httpx.TimeoutException:
            raise HTTPException(status_code=504, detail="Request timeout - Ollama took too long to respond")
        except Exception as e:
            raise HTTPException(status_code=500, detail=f"Error communicating with Ollama: {str(e)}")

# Initialize service
ollama_service = OllamaService()

@router.get("/status")
async def get_ollama_status():
    """Get Ollama connection status and available models"""
    return await ollama_service.check_ollama_status()

@router.post("/chat", response_model=ChatResponse)
async def chat_with_ollama(request: ChatRequest):
    """Send a message to Ollama and get a response"""
    result = await ollama_service.send_message(
        message=request.message,
        model=request.model,
        conversation_history=request.conversation_history
    )
    return ChatResponse(**result)

@router.get("/models")
async def get_available_models():
    """Get list of available Ollama models"""
    status = await ollama_service.check_ollama_status()
    if status["status"] == "connected":
        return {"models": status["models"]}
    else:
        return {"models": [], "error": status.get("message", "Ollama not available")}

@router.post("/pull-model")
async def pull_model(model_name: str):
    """Pull a new model from Ollama registry"""
    try:
        async with httpx.AsyncClient(timeout=300.0) as client:  # 5 minute timeout for model pulls
            response = await client.post(
                f"{ollama_service.ollama_url}/api/pull",
                json={"name": model_name}
            )
            
            if response.status_code == 200:
                return {"status": "success", "message": f"Model {model_name} pulled successfully"}
            else:
                raise HTTPException(status_code=500, detail=f"Failed to pull model: {response.status_code}")
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error pulling model: {str(e)}")