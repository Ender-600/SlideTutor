# AI Tutor MVP - File Index

Complete index of all files in the project.

## 📚 Documentation

| File | Purpose |
|------|---------|
| `README.md` | Main documentation - start here |
| `QUICKSTART.md` | 5-minute getting started guide |
| `ARCHITECTURE.md` | Technical deep-dive and design decisions |
| `VERIFICATION.md` | Comprehensive testing checklist |
| `PROJECT_COMPLETE.md` | Deliverables summary and completion status |
| `INDEX.md` | This file - complete file listing |
| `LICENSE` | MIT License |

## 🏗️ Infrastructure

| File | Purpose |
|------|---------|
| `docker-compose.yml` | Orchestrates postgres, api, web services |
| `Makefile` | Development commands (up, down, test, lint, etc.) |
| `.gitignore` | Git ignore patterns |
| `.dockerignore` | Docker build ignore patterns |
| `package.json` | Root npm workspace configuration |

## 🔧 Scripts

| File | Purpose |
|------|---------|
| `scripts/setup.sh` | Environment setup and dependency checks |
| `scripts/test-api.sh` | API smoke tests |

## 📦 Shared Schema (packages/shared/)

Single source of truth for Step Script protocol.

| File | Purpose |
|------|---------|
| `step-schema.json` | JSON Schema definition |
| `types.ts` | TypeScript types for frontend |
| `models.py` | Pydantic models for backend |
| `package.json` | Shared package metadata |

## 🐍 Backend (apps/api/)

FastAPI backend service.

### Core Files

| File | Purpose |
|------|---------|
| `main.py` | FastAPI app, routes, endpoints |
| `database.py` | SQLAlchemy models (Deck, Event) |
| `renderer.py` | PPTX/PDF → PNG rendering pipeline |
| `planner.py` | Dummy Step Script generator |
| `pyproject.toml` | Python dependencies and config |
| `Dockerfile` | API container definition |

### Supporting Files

| File | Purpose |
|------|---------|
| `__init__.py` | Package marker |
| `shared/__init__.py` | Shared models import |
| `tests/__init__.py` | Tests package marker |
| `tests/test_api.py` | Pytest tests |

### Generated/Runtime

- `storage/` - Uploaded files and rendered slides (created at runtime)

## 🌐 Frontend (apps/web/)

Next.js frontend application.

### Configuration

| File | Purpose |
|------|---------|
| `package.json` | Dependencies and scripts |
| `tsconfig.json` | TypeScript configuration |
| `next.config.js` | Next.js config (API proxy) |
| `.eslintrc.json` | ESLint configuration |
| `.prettierrc` | Prettier formatting config |
| `Dockerfile` | Web container definition |

### Application (App Router)

| File | Purpose |
|------|---------|
| `app/layout.tsx` | Root layout component |
| `app/globals.css` | Global styles |
| `app/page.tsx` | Home page with upload UI |
| `app/page.module.css` | Home page styles |
| `app/deck/[id]/page.tsx` | Deck player page (main feature) |
| `app/deck/[id]/page.module.css` | Deck player styles |

### Components

| File | Purpose |
|------|---------|
| `components/SlideOverlay.tsx` | SVG overlay renderer |
| `components/SlideOverlay.module.css` | Overlay styles |

### Libraries

| File | Purpose |
|------|---------|
| `lib/stepRunner.ts` | StepRunner state machine |
| `lib/stepRunner.test.ts` | StepRunner unit tests |
| `lib/eventLogger.ts` | Event logging utility |

### Static Assets

| Directory | Purpose |
|-----------|---------|
| `public/` | Static files served by Next.js |

## 📊 Data Models

### Database Tables (PostgreSQL)

#### decks
```sql
id: VARCHAR (PK)
title: VARCHAR
original_filename: VARCHAR
file_path: VARCHAR
slide_count: INTEGER
status: VARCHAR ('processing', 'ready', 'error')
error_message: TEXT
created_at: TIMESTAMP
```

#### events
```sql
id: SERIAL (PK)
deck_id: VARCHAR (indexed)
session_id: VARCHAR (indexed)
event_type: VARCHAR (indexed)
timestamp: TIMESTAMP (indexed)
payload: JSONB
```

## 🎯 Key Interfaces

### Step Script

Defined in `packages/shared/step-schema.json`

```typescript
interface StepScript {
  deck_title: string;
  slides: SlideScript[];
}

interface SlideScript {
  slide_index: number;
  steps: Step[];
}

interface Step {
  action: StepAction;
  slide?: number;        // for goto
  target?: Target;       // for highlight, dim_except, zoom_to
  text?: string;         // for speak
  question?: string;     // for ask
}

interface Target {
  bbox: [number, number, number, number]; // [x1, y1, x2, y2] in [0,1]
}
```

### API Request/Response

```typescript
// Upload
POST /api/decks/upload
FormData { file: File }
→ { deck_id, deck_title, slide_count, status }

// Get Metadata
GET /api/decks/{deck_id}
→ DeckMetadata

// Generate Plan
POST /api/decks/{deck_id}/plan
→ { script: StepScript }

// Answer Question
POST /api/decks/{deck_id}/answer
{ deck_id, question, current_slide }
→ { answer_steps: Step[] }

// Log Event
POST /api/events
EventPayload
→ { status, event_id }
```

## 🔄 Data Flow

### 1. Upload Flow

```
User → Web (Upload Form)
  ↓
POST /api/decks/upload
  ↓
API: Save file to storage/
  ↓
Renderer: PPTX → PDF → PNG
  ↓
Database: INSERT INTO decks
  ↓
← { deck_id }
  ↓
Web: Redirect to /deck/{deck_id}
```

### 2. Playback Flow

```
Web: Load /deck/{deck_id}
  ↓
GET /api/decks/{deck_id}
  ↓
POST /api/decks/{deck_id}/plan
  ↓
← { script: StepScript }
  ↓
StepRunner.start()
  ↓
Execute steps sequentially
  ↓
POST /api/events (for each action)
```

### 3. Question Flow

```
User: Type question + Ask
  ↓
StepRunner.pause()
  ↓
POST /api/decks/{deck_id}/answer
  ↓
← { answer_steps }
  ↓
StepRunner.insertSteps(answer_steps)
  ↓
StepRunner.resume()
  ↓
Execute answer steps, then continue script
```

## 🧪 Testing

| File | Tests |
|------|-------|
| `apps/api/tests/test_api.py` | Health check, schema validation |
| `apps/web/lib/stepRunner.test.ts` | State machine logic |
| `scripts/test-api.sh` | API smoke tests |

## 🚀 Running the System

### Production Mode (Docker)

```bash
docker compose up --build
```

Starts:
- PostgreSQL on port 5432
- FastAPI on port 8000
- Next.js on port 3000

### Development Mode (Local)

```bash
# Terminal 1: PostgreSQL
docker compose up postgres

# Terminal 2: API
cd apps/api
pip install -e .[dev]
uvicorn main:app --reload

# Terminal 3: Web
cd apps/web
npm install
npm run dev
```

## 📈 Metrics

- **Total Files:** ~40 source files
- **Lines of Code:** ~4100 lines
- **Dependencies:** 15+ Python packages, 10+ npm packages
- **Services:** 3 containers (postgres, api, web)
- **Endpoints:** 7 API endpoints
- **Database Tables:** 2 tables
- **React Components:** 4 components
- **Documentation:** 6 markdown files

## 🔗 Cross-References

- Frontend imports shared types from `@ai-tutor/shared`
- Backend imports shared models from `shared.models`
- Docker Compose mounts shared package into both containers
- API serves slide images from storage via static file mount
- Web proxies `/api/*` and `/storage/*` to backend

## 🎓 Learning Path

For new developers:

1. Start with `QUICKSTART.md` - Get it running
2. Read `README.md` - Understand features
3. Review `ARCHITECTURE.md` - Learn design
4. Check `packages/shared/step-schema.json` - Core protocol
5. Study `lib/stepRunner.ts` - State machine
6. Study `apps/api/main.py` - API structure
7. Read `VERIFICATION.md` - Test everything

## 🔍 Common Tasks

### Add a new Step action

1. Update `packages/shared/step-schema.json`
2. Update `packages/shared/types.ts`
3. Update `packages/shared/models.py`
4. Add handler in `lib/stepRunner.ts`
5. Test in `lib/stepRunner.test.ts`

### Add a new API endpoint

1. Add route in `apps/api/main.py`
2. Add Pydantic models if needed
3. Update frontend to call endpoint
4. Add test in `apps/api/tests/test_api.py`

### Add a new page

1. Create `app/[route]/page.tsx`
2. Create `app/[route]/page.module.css`
3. Add navigation links
4. Update documentation

## 💾 Storage Layout

```
storage/
└── {deck_id}/
    ├── original.pptx (or .pdf)
    └── slides/
        ├── slide-1.png
        ├── slide-2.png
        └── ...
```

## 🔐 Security Notes

**Phase 0 (Current):**
- No authentication
- No rate limiting
- No file size limits
- No input sanitization

**Phase 1+ (TODO):**
- JWT authentication
- Per-user rate limits
- 50MB file size limit
- Path traversal prevention
- SQL injection prevention (SQLAlchemy helps)
- XSS prevention (React helps)

## 📊 Database Queries

Useful for debugging:

```sql
-- List all decks
SELECT id, title, status, slide_count, created_at FROM decks;

-- Count events by type
SELECT event_type, COUNT(*) FROM events GROUP BY event_type;

-- Recent events for a deck
SELECT * FROM events 
WHERE deck_id = 'xxx' 
ORDER BY timestamp DESC 
LIMIT 10;

-- User sessions
SELECT DISTINCT session_id FROM events;
```

---

**Last Updated:** January 5, 2026  
**Version:** Phase 0 MVP  
**Status:** Complete ✅

