"""
AI Tutor FastAPI Backend
"""

import os
import uuid
import shutil
from datetime import datetime
from pathlib import Path
from typing import List

from fastapi import FastAPI, UploadFile, File, HTTPException, Depends
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import JSONResponse
from sqlalchemy.orm import Session

from database import init_db, get_db, Deck, Event
from renderer import render_deck, RenderError, check_dependencies
from planner import generate_plan, generate_answer_steps
from shared.models import (
    DeckMetadata,
    PlanRequest,
    PlanResponse,
    AnswerRequest,
    AnswerResponse,
    EventPayload,
)

app = FastAPI(title="AI Tutor API", version="0.1.0")

# CORS middleware for local development
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://web:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Storage configuration
STORAGE_ROOT = os.getenv("STORAGE_ROOT", "./storage")
os.makedirs(STORAGE_ROOT, exist_ok=True)

# Mount storage for serving slide images
app.mount("/storage", StaticFiles(directory=STORAGE_ROOT), name="storage")


@app.on_event("startup")
async def startup_event():
    """Initialize database on startup"""
    init_db()
    print("✅ Database initialized")
    
    # Check rendering dependencies
    deps_ok, missing = check_dependencies()
    if not deps_ok:
        print(f"⚠️  WARNING: Missing rendering dependencies: {', '.join(missing)}")
        print("   Document rendering will fail. See README for installation instructions.")
    else:
        print("✅ Rendering dependencies available")


@app.get("/health")
async def health_check():
    """Health check endpoint"""
    deps_ok, missing = check_dependencies()
    return {
        "status": "ok",
        "dependencies": {
            "available": deps_ok,
            "missing": missing if not deps_ok else []
        }
    }


@app.post("/api/decks/upload")
async def upload_deck(
    file: UploadFile = File(...),
    db: Session = Depends(get_db)
):
    """
    Upload a PPTX or PDF deck and render slides to images.
    Returns deck_id for subsequent operations.
    """
    # Validate file type
    if not file.filename:
        raise HTTPException(status_code=400, detail="No filename provided")
    
    file_ext = os.path.splitext(file.filename)[1].lower()
    if file_ext not in [".pdf", ".pptx", ".ppt"]:
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported file type: {file_ext}. Only PDF and PPTX are supported."
        )
    
    # Generate deck ID
    deck_id = str(uuid.uuid4())
    deck_dir = os.path.join(STORAGE_ROOT, deck_id)
    os.makedirs(deck_dir, exist_ok=True)
    
    # Save uploaded file
    file_path = os.path.join(deck_dir, file.filename)
    try:
        with open(file_path, "wb") as f:
            shutil.copyfileobj(file.file, f)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to save file: {str(e)}")
    
    # Create deck record
    deck_title = os.path.splitext(file.filename)[0]
    deck = Deck(
        id=deck_id,
        title=deck_title,
        original_filename=file.filename,
        file_path=file_path,
        status="processing"
    )
    db.add(deck)
    db.commit()
    
    # Render slides
    try:
        slide_count, image_paths = render_deck(file_path, deck_id, STORAGE_ROOT)
        deck.slide_count = slide_count
        deck.status = "ready"
        db.commit()
        
        return {
            "deck_id": deck_id,
            "deck_title": deck_title,
            "slide_count": slide_count,
            "status": "ready"
        }
    except RenderError as e:
        deck.status = "error"
        deck.error_message = str(e)
        db.commit()
        raise HTTPException(status_code=500, detail=str(e))
    except Exception as e:
        deck.status = "error"
        deck.error_message = f"Unexpected error: {str(e)}"
        db.commit()
        raise HTTPException(status_code=500, detail=f"Rendering failed: {str(e)}")


@app.get("/api/decks/{deck_id}", response_model=DeckMetadata)
async def get_deck(deck_id: str, db: Session = Depends(get_db)):
    """Get deck metadata including slide URLs"""
    deck = db.query(Deck).filter(Deck.id == deck_id).first()
    
    if not deck:
        raise HTTPException(status_code=404, detail="Deck not found")
    
    if deck.status == "error":
        raise HTTPException(status_code=500, detail=f"Deck rendering failed: {deck.error_message}")
    
    if deck.status == "processing":
        raise HTTPException(status_code=202, detail="Deck is still processing")
    
    # Generate slide URLs
    slides_dir = os.path.join(STORAGE_ROOT, deck_id, "slides")
    slide_files = sorted(Path(slides_dir).glob("slide-*.png"))
    
    # Use relative URLs that will be served by the /storage mount
    slide_urls = [
        f"/storage/{deck_id}/slides/{f.name}"
        for f in slide_files
    ]
    
    return DeckMetadata(
        deck_id=deck.id,
        deck_title=deck.title,
        slide_count=deck.slide_count,
        slide_urls=slide_urls,
        created_at=deck.created_at.isoformat()
    )


@app.post("/api/decks/{deck_id}/plan", response_model=PlanResponse)
async def plan_deck(deck_id: str, db: Session = Depends(get_db)):
    """
    Generate a Step Script plan for the deck.
    Phase 0: Uses dummy planner.
    """
    deck = db.query(Deck).filter(Deck.id == deck_id).first()
    
    if not deck:
        raise HTTPException(status_code=404, detail="Deck not found")
    
    if deck.status != "ready":
        raise HTTPException(status_code=400, detail=f"Deck not ready (status: {deck.status})")
    
    # Generate plan using dummy planner
    script = generate_plan(deck_id, deck.title, deck.slide_count)
    
    return PlanResponse(script=script)


@app.post("/api/decks/{deck_id}/answer", response_model=AnswerResponse)
async def answer_question(
    deck_id: str,
    request: AnswerRequest,
    db: Session = Depends(get_db)
):
    """
    Answer a user question during lecture playback.
    Phase 0: Returns dummy answer steps.
    """
    deck = db.query(Deck).filter(Deck.id == deck_id).first()
    
    if not deck:
        raise HTTPException(status_code=404, detail="Deck not found")
    
    # Validate request deck_id matches path
    if request.deck_id != deck_id:
        raise HTTPException(status_code=400, detail="Deck ID mismatch")
    
    # Generate answer steps
    answer_steps = generate_answer_steps(request.question, request.current_slide)
    
    return AnswerResponse(answer_steps=answer_steps)


@app.post("/api/events")
async def log_event(event: EventPayload, db: Session = Depends(get_db)):
    """
    Log an event (step execution, user interaction, etc.)
    All events are stored in Postgres for analysis.
    """
    db_event = Event(
        deck_id=event.deck_id,
        session_id=event.session_id,
        event_type=event.event_type,
        timestamp=datetime.fromisoformat(event.timestamp),
        payload=event.payload
    )
    db.add(db_event)
    db.commit()
    
    return {"status": "logged", "event_id": db_event.id}


@app.get("/api/events/{deck_id}")
async def get_events(
    deck_id: str,
    session_id: str = None,
    event_type: str = None,
    limit: int = 100,
    db: Session = Depends(get_db)
):
    """
    Query events for a deck (optionally filtered by session_id and event_type)
    """
    query = db.query(Event).filter(Event.deck_id == deck_id)
    
    if session_id:
        query = query.filter(Event.session_id == session_id)
    
    if event_type:
        query = query.filter(Event.event_type == event_type)
    
    events = query.order_by(Event.timestamp.desc()).limit(limit).all()
    
    return {
        "events": [
            {
                "id": e.id,
                "deck_id": e.deck_id,
                "session_id": e.session_id,
                "event_type": e.event_type,
                "timestamp": e.timestamp.isoformat(),
                "payload": e.payload
            }
            for e in events
        ]
    }


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000, reload=True)

