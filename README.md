# AI Lecture Tutor - Phase 0 MVP

A production-lean monorepo for an interactive AI-powered lecture playback system. Upload PowerPoint or PDF decks, and the system will guide viewers through slides with automated narration, highlighting, and the ability to ask questions at any time.

## 🚀 Quick Start

**One command to run everything:**

```bash
docker compose up --build
```

Then open [http://localhost:3000](http://localhost:3000) in your browser.

## 📋 Prerequisites

- **Docker & Docker Compose** (required)
- **Node.js 20+** (optional, for local development)
- **Python 3.11+** (optional, for local development)

### Required System Dependencies (for document rendering)

The API container includes these dependencies, but if you run the API locally, you'll need:

**macOS:**

```bash
brew install poppler libreoffice
```

**Ubuntu/Debian:**

```bash
sudo apt-get install poppler-utils libreoffice
```

**Note:** If these are missing, the upload will fail with a clear error message. The health endpoint (`/health`) will report which dependencies are missing.

## 🏗️ Architecture

### Monorepo Structure

```
ai-tutor/
├── apps/
│   ├── api/          # FastAPI backend (Python 3.11+)
│   │   ├── main.py
│   │   ├── database.py
│   │   ├── renderer.py
│   │   ├── planner.py
│   │   └── tests/
│   └── web/          # Next.js frontend (TypeScript, App Router)
│       ├── app/
│       ├── components/
│       └── lib/
├── packages/
│   └── shared/       # Single source of truth for Step Script schema
│       ├── step-schema.json  # JSON Schema
│       ├── types.ts          # TypeScript types
│       └── models.py         # Pydantic models
├── docker-compose.yml
└── README.md
```

### Tech Stack

- **Backend:** FastAPI, SQLAlchemy, PostgreSQL, LibreOffice (PPTX→PDF), pdftoppm (PDF→PNG)
- **Frontend:** Next.js 14 (App Router), React, TypeScript
- **Database:** PostgreSQL 15
- **Infrastructure:** Docker Compose

## 🎯 Features Implemented (Phase 0)

### ✅ Full End-to-End Flow

1. **Upload PPTX/PDF** → Rendered to slide images
2. **Generate Step Script** → Dummy planner creates navigation + narration
3. **Interactive Playback** → StepRunner executes script with overlays
4. **User Interrupts** → Ask questions, get answers (dummy for now), resume playback
5. **Event Logging** → All interactions logged to PostgreSQL

### Supported Step Actions

- `goto`, `next`, `prev` - Navigation
- `highlight` - Draw yellow border around region
- `dim_except` - Dim everything except focus region
- `zoom_to` - Zoom indicator (visual cue)
- `clear_overlays` - Remove all visual overlays
- `speak` - Display caption with auto-timing
- `ask` - Show question with continue button
- `wait_user` - Pause until user continues or asks question

All actions use **normalized bounding boxes** `[x1, y1, x2, y2]` in range `[0, 1]`.

## 🧪 API Endpoints

### Core Endpoints

| Method | Endpoint                      | Description                      |
| ------ | ----------------------------- | -------------------------------- |
| GET    | `/health`                     | Health check + dependency status |
| POST   | `/api/decks/upload`           | Upload PPTX/PDF, render slides   |
| GET    | `/api/decks/{deck_id}`        | Get deck metadata + slide URLs   |
| POST   | `/api/decks/{deck_id}/plan`   | Generate Step Script             |
| POST   | `/api/decks/{deck_id}/answer` | Ask question, get answer steps   |
| POST   | `/api/events`                 | Log event                        |
| GET    | `/api/events/{deck_id}`       | Query events                     |

### API Documentation

Once running, visit [http://localhost:8000/docs](http://localhost:8000/docs) for interactive Swagger UI.

## 🔄 Development Workflow

### Start Development Environment

```bash
# Start all services (postgres, api, web)
docker compose up --build

# Or use make
make up
```

### View Logs

```bash
docker compose logs -f

# Or for specific service
docker compose logs -f api
docker compose logs -f web
```

### Stop Services

```bash
docker compose down

# Or with make
make down
```

### Clean Everything

```bash
make clean  # Removes volumes, caches, node_modules, etc.
```

## 🧑‍💻 Local Development (without Docker)

If you prefer running services locally:

### Backend (API)

```bash
cd apps/api

# Install dependencies (using pip or uv)
pip install -e .[dev]

# Start PostgreSQL (or use docker compose up postgres)
# Set DATABASE_URL environment variable

# Run API
uvicorn main:app --reload --port 8000
```

### Frontend (Web)

```bash
cd apps/web

# Install dependencies
npm install

# Start dev server
npm run dev
```

The frontend will proxy API requests to `http://localhost:8000`.

## 🧪 Testing

### Backend Tests

```bash
cd apps/api
pytest
```

**Tests included:**

- Health check endpoint
- Step Script validation (schema compliance)
- Answer step generation

### Frontend Tests

```bash
cd apps/web
npm test  # Once Jest is configured
```

**Tests included:**

- StepRunner state machine logic (basic unit tests)

## 🎨 Linting & Formatting

### Backend

```bash
cd apps/api

# Lint
ruff check .

# Format
black .
```

### Frontend

```bash
cd apps/web

# Lint
npm run lint

# Format
npm run format
```

## 📊 Database Schema

### Tables

**decks**

- `id` (string, PK) - UUID
- `title` (string)
- `original_filename` (string)
- `file_path` (string)
- `slide_count` (int)
- `status` (string) - `processing`, `ready`, `error`
- `error_message` (text, nullable)
- `created_at` (timestamp)

**events**

- `id` (int, PK, autoincrement)
- `deck_id` (string, indexed)
- `session_id` (string, indexed)
- `event_type` (string, indexed)
- `timestamp` (timestamp, indexed)
- `payload` (jsonb)

### Event Types Logged

- `deck_loaded` - Deck metadata fetched
- `playback_started` - User started lecture
- `playback_paused` - User paused
- `playback_resumed` - User resumed
- `step_executed` - Each step execution
- `user_question` - User asked a question
- `answer_inserted` - Answer steps inserted

## 🔧 Configuration

### Environment Variables

Create a `.env` file (see `.env.example`):

```env
# Backend
DATABASE_URL=postgresql://postgres:postgres@postgres:5432/ai_tutor
STORAGE_ROOT=/app/storage

# Frontend
NEXT_PUBLIC_API_URL=http://localhost:8000
```

## 📦 Shared Schema

The **Step Script schema** is defined once in `packages/shared/step-schema.json` and used to generate:

- **TypeScript types** (`types.ts`) for frontend
- **Pydantic models** (`models.py`) for backend validation

This ensures frontend and backend never drift out of sync.

## 🐛 Troubleshooting

### Upload fails with "Missing dependencies"

The rendering pipeline requires `libreoffice` and `pdftoppm`. Check the health endpoint:

```bash
curl http://localhost:8000/health
```

If dependencies are missing:

- **In Docker:** They should be pre-installed in the API image. If not, rebuild: `docker compose build api`
- **Local development:** Install manually (see Prerequisites)

### Port conflicts

If ports 3000, 5432, or 8000 are in use:

1. Stop conflicting services
2. Or modify `docker-compose.yml` to use different ports

### Database connection errors

Ensure PostgreSQL is healthy:

```bash
docker compose ps
```

If `ai-tutor-postgres` is unhealthy, try:

```bash
docker compose down -v  # Removes volumes
docker compose up postgres
```

### Frontend can't reach API

Check `next.config.js` rewrites. API requests to `/api/*` are proxied to the backend. If running services separately, set `NEXT_PUBLIC_API_URL` environment variable.

## 📝 Manual Verification Checklist

After starting the system, verify:

- [ ] Visit http://localhost:3000 - Home page loads
- [ ] Upload a PPTX or PDF file
- [ ] Redirected to `/deck/{deck_id}` page
- [ ] Slides are rendered and displayed
- [ ] Click "Start Lecture" - Playback begins
- [ ] Captions appear with narration
- [ ] Highlight overlays draw on slides
- [ ] Click "Pause" and "Continue" - State changes correctly
- [ ] Type a question and click "Ask"
- [ ] Answer steps are inserted and played
- [ ] Check http://localhost:8000/docs - Swagger UI loads
- [ ] Query events: `GET /api/events/{deck_id}` - Events are logged

## 🚧 Known Limitations (Phase 0)

This is an MVP with **dummy implementations**:

- **No real AI:** Planner generates hardcoded scripts, answers are canned responses
- **No OCR/element detection:** Bounding boxes are hardcoded defaults
- **Synchronous rendering:** Blocking upload (no background workers)
- **Basic error handling:** Minimal retries or graceful degradation
- **No authentication:** Open access to all endpoints

Future phases will address these with real ML models, async workers, and production hardening.

## 🤝 Contributing

This is a Phase 0 MVP. For production:

1. Add authentication/authorization
2. Implement real AI planner (OCR, element detection, script generation)
3. Add async rendering with Redis queue + Celery workers
4. Implement comprehensive error handling and retries
5. Add monitoring (Prometheus, Grafana)
6. Add CI/CD pipeline

## 📄 License

MIT License - See LICENSE file for details

---

**Built with ❤️ for interactive education**

For questions or issues, please open a GitHub issue.
