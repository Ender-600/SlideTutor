# AI Tutor Architecture - Phase 0

## System Overview

```
┌─────────────────────────────────────────────────────────────────┐
│                         User Browser                            │
│                                                                 │
│  ┌──────────────┐                                               │
│  │  Home Page   │  Upload PPTX/PDF                              │
│  │  (Next.js)   │─────────────┐                                 │
│  └──────────────┘             │                                 │
│                               ▼                                 │
│  ┌──────────────────────────────────────┐                       │
│  │      Deck Player Page                │                       │
│  │  ┌────────────┐  ┌────────────────┐  │                       │
│  │  │ Slide View │  │  StepRunner    │  │                       │
│  │  │  + Overlay │  │  State Machine │  │                       │
│  │  └────────────┘  └────────────────┘  │                       │
│  │  ┌────────────┐  ┌────────────────┐  │                       │
│  │  │  Controls  │  │  Question UI   │  │                       │
│  │  └────────────┘  └────────────────┘  │                       │
│  └──────────────────────────────────────┘                       │
└─────────────────────────────────────────────────────────────────┘
                         │
                         │ HTTP/REST API
                         ▼
┌─────────────────────────────────────────────────────────────────┐
│                     FastAPI Backend                             │
│                                                                 │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐          │
│  │    Upload    │  │   Renderer   │  │   Planner    │          │
│  │   Handler    │  │  (LibreOffice│  │   (Dummy)    │          │
│  │              │  │   + pdftoppm)│  │              │          │
│  └──────────────┘  └──────────────┘  └──────────────┘          │
│         │                  │                  │                 │
│         ▼                  ▼                  ▼                 │
│  ┌──────────────────────────────────────────────────┐          │
│  │            SQLAlchemy ORM Layer                  │          │
│  └──────────────────────────────────────────────────┘          │
│                         │                                       │
└─────────────────────────┼───────────────────────────────────────┘
                          │
                          ▼
┌─────────────────────────────────────────────────────────────────┐
│                    PostgreSQL Database                          │
│                                                                 │
│  ┌──────────────┐              ┌──────────────┐                │
│  │    decks     │              │    events    │                │
│  │  (metadata)  │              │  (telemetry) │                │
│  └──────────────┘              └──────────────┘                │
└─────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────┐
│                      File Storage                               │
│                                                                 │
│  storage/{deck_id}/                                             │
│    ├── original.pptx                                            │
│    └── slides/                                                  │
│        ├── slide-1.png                                          │
│        ├── slide-2.png                                          │
│        └── ...                                                  │
└─────────────────────────────────────────────────────────────────┘
```

## Data Flow

### 1. Upload & Render Flow

```
User → Upload PPTX/PDF
  ↓
FastAPI: POST /api/decks/upload
  ↓
Save file to storage/{deck_id}/
  ↓
Renderer:
  - If PPTX: LibreOffice → PDF
  - PDF → pdftoppm → PNG images
  ↓
Store metadata in PostgreSQL (decks table)
  ↓
Return deck_id to frontend
  ↓
Frontend redirects to /deck/{deck_id}
```

### 2. Playback Flow

```
User visits /deck/{deck_id}
  ↓
Fetch metadata: GET /api/decks/{deck_id}
  ↓
Fetch plan: POST /api/decks/{deck_id}/plan
  ↓
Planner generates Step Script (dummy logic)
  ↓
Frontend initializes StepRunner with script
  ↓
User clicks "Start Lecture"
  ↓
StepRunner executes steps sequentially:
  - Navigation (goto, next, prev)
  - Overlays (highlight, dim_except, zoom_to)
  - Narration (speak)
  - Pauses (wait_user, ask)
  ↓
Each action logs event to backend
  ↓
Event stored in PostgreSQL (events table)
```

### 3. Question & Answer Flow

```
User types question during playback
  ↓
Frontend pauses StepRunner
  ↓
POST /api/decks/{deck_id}/answer
  {
    "question": "...",
    "current_slide": N
  }
  ↓
Backend generates answer steps (dummy logic)
  ↓
Frontend inserts answer steps into queue
  ↓
StepRunner resumes with answer steps first
  ↓
After answer completes, original script continues
```

## Component Details

### Frontend (Next.js)

**Key Files:**

- `app/page.tsx` - Home page with upload UI
- `app/deck/[id]/page.tsx` - Deck player page
- `lib/stepRunner.ts` - State machine for script execution
- `lib/eventLogger.ts` - Event logging utility
- `components/SlideOverlay.tsx` - SVG overlay renderer

**State Management:**

- React useState for local component state
- StepRunner class encapsulates playback state
- Callback pattern for state updates

**Rendering:**

- Server-side rendering for initial page load
- Client-side hydration for interactivity
- CSS Modules for component styling

### Backend (FastAPI)

**Key Files:**

- `main.py` - API routes and app configuration
- `database.py` - SQLAlchemy models and session management
- `renderer.py` - Document rendering pipeline
- `planner.py` - Dummy plan generation logic

**Endpoints:**

- `/health` - Health check + dependency status
- `/api/decks/upload` - Upload and render deck
- `/api/decks/{deck_id}` - Get deck metadata
- `/api/decks/{deck_id}/plan` - Generate Step Script
- `/api/decks/{deck_id}/answer` - Get answer steps
- `/api/events` - Log event
- `/api/events/{deck_id}` - Query events

**Database Schema:**

```sql
-- Decks table
CREATE TABLE decks (
    id VARCHAR PRIMARY KEY,
    title VARCHAR NOT NULL,
    original_filename VARCHAR NOT NULL,
    file_path VARCHAR NOT NULL,
    slide_count INTEGER DEFAULT 0,
    status VARCHAR DEFAULT 'processing',
    error_message TEXT,
    created_at TIMESTAMP DEFAULT NOW()
);

-- Events table
CREATE TABLE events (
    id SERIAL PRIMARY KEY,
    deck_id VARCHAR NOT NULL,
    session_id VARCHAR NOT NULL,
    event_type VARCHAR NOT NULL,
    timestamp TIMESTAMP DEFAULT NOW(),
    payload JSONB NOT NULL
);

CREATE INDEX idx_events_deck_id ON events(deck_id);
CREATE INDEX idx_events_session_id ON events(session_id);
CREATE INDEX idx_events_type ON events(event_type);
CREATE INDEX idx_events_timestamp ON events(timestamp);
```

### Shared Schema (packages/shared)

**Single Source of Truth:**

- `step-schema.json` - JSON Schema definition
- `types.ts` - TypeScript types for frontend
- `models.py` - Pydantic models for backend

**Schema Validation:**

- Backend validates all scripts with Pydantic before returning
- Frontend validates context before rendering
- Prevents schema drift between frontend/backend

## Step Script Protocol

### Normalized Coordinates

All bounding boxes use normalized coordinates `[x1, y1, x2, y2]` where:

- `x1, x2` are in range `[0, 1]` (0 = left edge, 1 = right edge)
- `y1, y2` are in range `[0, 1]` (0 = top edge, 1 = bottom edge)

Example: `[0.25, 0.25, 0.75, 0.75]` = center 50% of slide

### Action Types

| Action           | Required Fields | Purpose                         |
| ---------------- | --------------- | ------------------------------- |
| `goto`           | `slide`         | Navigate to specific slide      |
| `next`           | -               | Advance to next slide           |
| `prev`           | -               | Go back to previous slide       |
| `highlight`      | `target.bbox`   | Draw yellow border              |
| `dim_except`     | `target.bbox`   | Dim everything except region    |
| `zoom_to`        | `target.bbox`   | Visual zoom indicator           |
| `clear_overlays` | -               | Remove all overlays             |
| `speak`          | `text`          | Display caption                 |
| `ask`            | `question`      | Show question + continue button |
| `wait_user`      | -               | Pause until user continues      |

### Script Structure

```json
{
  "deck_title": "Introduction to AI",
  "slides": [
    {
      "slide_index": 0,
      "steps": [
        { "action": "goto", "slide": 0 },
        {
          "action": "highlight",
          "target": { "bbox": [0.1, 0.1, 0.9, 0.3] }
        },
        { "action": "speak", "text": "Welcome to slide 1" },
        { "action": "clear_overlays" },
        { "action": "wait_user" }
      ]
    }
  ]
}
```

## Logging & Telemetry

### Event Types

- `deck_loaded` - User opened deck page
- `playback_started` - Lecture playback began
- `playback_paused` - User paused
- `playback_resumed` - User resumed
- `step_executed` - Each step execution
- `user_question` - User asked question
- `answer_inserted` - Answer steps added to queue

### Event Payload

All events include:

```json
{
  "deck_id": "uuid",
  "session_id": "uuid",
  "event_type": "string",
  "timestamp": "ISO8601",
  "payload": {
    "step_index": 5,
    "slide": 2,
    "state": "running",
    ...
  }
}
```

Session IDs are stored in localStorage for tracking user sessions across page reloads.

## Rendering Pipeline

### PPTX → PNG

```
1. User uploads PPTX
2. Save to storage/{deck_id}/original.pptx
3. Convert to PDF:
   libreoffice --headless --convert-to pdf original.pptx
4. Convert PDF to images:
   pdftoppm -png -r 150 temp.pdf slide
5. Output: slide-1.png, slide-2.png, ...
6. Delete temp.pdf
7. Update database with slide_count
```

### PDF → PNG

```
1. User uploads PDF
2. Save to storage/{deck_id}/original.pdf
3. Convert to images:
   pdftoppm -png -r 150 original.pdf slide
4. Output: slide-1.png, slide-2.png, ...
5. Update database with slide_count
```

### Error Handling

- Missing dependencies → Clear error message + README reference
- Conversion timeout (60s for PPTX→PDF, 120s for PDF→PNG)
- File type validation before processing
- Status tracking in database (processing, ready, error)

## Security Considerations (Phase 0)

**Current State (MVP):**

- ❌ No authentication
- ❌ No rate limiting
- ❌ No file size limits (except FastAPI default)
- ❌ No input sanitization (beyond file type check)
- ❌ Storage is persistent (no cleanup)

**Production TODOs:**

- ✅ Add authentication (JWT tokens)
- ✅ Implement rate limiting (per user/IP)
- ✅ Add file size limits (e.g., 50MB)
- ✅ Sanitize file names and paths
- ✅ Implement automatic cleanup (delete old decks)
- ✅ Add HTTPS/TLS
- ✅ Validate all user inputs
- ✅ Implement CORS properly for production domains

## Performance Characteristics

**Upload & Render:**

- Small deck (5 slides): ~5-10 seconds
- Medium deck (20 slides): ~20-30 seconds
- Large deck (50 slides): ~60-90 seconds

**Playback:**

- Step execution: ~500ms between steps
- Caption display: Dynamic based on text length (50ms per character)
- No buffering (all slides pre-rendered)

**Database:**

- Event inserts: <10ms
- Deck metadata fetch: <5ms
- Event queries: <50ms (for 1000 events)

## Scalability Limitations (Phase 0)

**Single-Threaded Rendering:**

- Uploads block API thread
- No parallel processing
- No queue system

**Future Improvements:**

- Redis + Celery for async rendering
- Background workers for long-running tasks
- WebSocket for real-time status updates

## Development vs Production

**Development (Current):**

- Hot reload enabled
- Verbose logging
- No SSL
- Local storage
- Single-node deployment

**Production (Future):**

- Compiled/optimized builds
- Structured logging
- HTTPS required
- S3/cloud storage
- Multi-node with load balancer
- CDN for static assets
- Database replication
- Redis cache layer

## Technology Choices Rationale

**FastAPI:** Modern, fast, auto-documentation, type hints
**Next.js:** React framework with SSR, excellent DX
**PostgreSQL:** Robust, JSONB support, good for telemetry
**Docker Compose:** Simple orchestration for local dev
**SQLAlchemy:** Pythonic ORM, migration support (future)
**Pydantic:** Runtime validation matching FastAPI
**TypeScript:** Type safety prevents runtime errors

## Phase 1 Roadmap

1. **Real AI Planner**

   - OCR for text extraction
   - Element detection (title, body, images)
   - Intelligent script generation

2. **Async Rendering**

   - Redis queue
   - Celery workers
   - WebSocket status updates

3. **Enhanced Player**

   - Audio narration (TTS)
   - Video clips support
   - Bookmarks/chapters

4. **Analytics Dashboard**

   - User engagement metrics
   - Common questions analysis
   - A/B testing for scripts

5. **Production Hardening**
   - Authentication
   - Rate limiting
   - Cloud storage
   - CDN integration
   - Monitoring (Prometheus/Grafana)
