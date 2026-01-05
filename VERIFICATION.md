# AI Tutor MVP - Verification Checklist

Use this checklist to verify the system is working correctly after deployment.

## 🚀 Initial Setup

- [ ] Docker and Docker Compose are installed
- [ ] Run `docker compose up --build`
- [ ] All 3 containers start successfully: `postgres`, `api`, `web`
- [ ] No errors in logs

## 🔍 System Health

- [ ] Visit http://localhost:8000/health
  - Should return `{"status": "ok", "dependencies": {"available": true}}`
  - If dependencies are missing, see README troubleshooting section

- [ ] Visit http://localhost:8000/docs
  - Swagger UI loads correctly
  - All endpoints are listed

- [ ] Visit http://localhost:3000
  - Home page loads with upload UI
  - No console errors in browser DevTools

## 📤 Upload & Render Flow

- [ ] On home page, click "Choose a file"
- [ ] Select a PPTX or PDF file (use a small deck, 3-5 slides)
- [ ] Click "Upload & Start"
- [ ] Upload progresses without errors
- [ ] Redirects to `/deck/{deck_id}`
- [ ] Slide images are displayed
- [ ] Slide counter shows correct count (e.g., "Slide 1 / 5")

## 🎬 Playback Flow

- [ ] On deck page, click "▶️ Start Lecture"
- [ ] State changes to "running"
- [ ] Slides advance automatically
- [ ] Yellow highlight boxes appear on slides
- [ ] Captions appear at bottom with narration text
- [ ] Captions auto-dismiss after reading time
- [ ] Click "⏸️ Pause" - state changes to "paused"
- [ ] Click "▶️ Continue" - playback resumes
- [ ] Playback completes with "✅ Lecture Complete" message

## ❓ Question & Answer Flow

- [ ] During playback, type a question in the "Ask a Question" box
- [ ] Click "❓ Ask"
- [ ] Playback pauses
- [ ] System fetches answer from API
- [ ] New highlight appears (center region)
- [ ] Answer caption is displayed
- [ ] Answer references the question asked
- [ ] Playback resumes automatically after answer
- [ ] Original script continues from where it paused

## 🧪 API Endpoints

Test using curl or Postman:

### Health Check
```bash
curl http://localhost:8000/health
```
Expected: `{"status": "ok", ...}`

### Get Deck Metadata (replace {deck_id} with actual ID)
```bash
curl http://localhost:8000/api/decks/{deck_id}
```
Expected: JSON with `deck_id`, `slide_count`, `slide_urls`, etc.

### Get Events (replace {deck_id})
```bash
curl http://localhost:8000/api/events/{deck_id}
```
Expected: JSON array of logged events

## 📊 Database Verification

Connect to PostgreSQL:

```bash
docker exec -it ai-tutor-postgres psql -U postgres -d ai_tutor
```

Check tables exist:
```sql
\dt
```
Expected: `decks` and `events` tables

Check deck was inserted:
```sql
SELECT id, title, status, slide_count FROM decks;
```

Check events are logged:
```sql
SELECT event_type, COUNT(*) FROM events GROUP BY event_type;
```
Expected: Multiple event types (deck_loaded, playback_started, step_executed, etc.)

## 🎨 Visual Elements

During playback, verify these overlay types work:

- [ ] **Highlight** - Yellow border box pulses
- [ ] **Dim Except** - Dark mask with focus region clear
- [ ] **Zoom To** - Blue zoom indicator box
- [ ] **Clear Overlays** - All overlays disappear

## 📱 Responsive Design

- [ ] Resize browser window
- [ ] Layout adapts on smaller screens
- [ ] All controls remain accessible

## 🐛 Error Handling

- [ ] Try uploading an unsupported file type (.docx)
  - Should show error: "Unsupported file type"
  
- [ ] Try accessing non-existent deck: http://localhost:3000/deck/invalid-id
  - Should show error message

- [ ] Stop API container: `docker stop ai-tutor-api`
  - Frontend should show connection error
  - Restart: `docker start ai-tutor-api`

## 📈 Performance

- [ ] Upload 10-slide deck completes in < 30 seconds
- [ ] Step execution is smooth with ~500ms between steps
- [ ] No memory leaks during 5+ minute playback session
- [ ] Browser DevTools Network tab shows API calls succeed

## 🔄 Session Persistence

- [ ] Open DevTools → Application → Local Storage
- [ ] Check `ai-tutor-session-id` exists
- [ ] Reload page - session ID persists
- [ ] New tab - different session ID generated

## 🧹 Cleanup

- [ ] Stop all services: `docker compose down`
- [ ] Remove volumes: `docker compose down -v`
- [ ] Restart: `docker compose up`
- [ ] System starts fresh with empty database

---

## ✅ Success Criteria

All checkboxes above should be ✓ for a successful MVP deployment.

## 📝 Notes

Record any issues or observations here:

- 
- 
- 

## 🚨 Common Issues

### Rendering fails
- **Cause:** Missing libreoffice or poppler-utils
- **Fix:** Rebuild API container: `docker compose build api`

### Port conflicts
- **Cause:** 3000, 5432, or 8000 already in use
- **Fix:** Change ports in `docker-compose.yml`

### Slow upload
- **Cause:** Large file or many slides
- **Fix:** Expected behavior (Phase 0 is synchronous). Use smaller test files.

### Database connection errors
- **Cause:** PostgreSQL not fully started
- **Fix:** Wait 10 seconds and retry, or check logs: `docker compose logs postgres`

