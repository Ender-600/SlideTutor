# Quick Start Guide - AI Tutor MVP

Get up and running in 5 minutes.

## Prerequisites

- Docker Desktop installed and running
- 4GB RAM available
- 2GB disk space

## Step 1: Clone & Setup

```bash
# If you haven't already, navigate to the project
cd ai-tutor

# Optional: Run setup script to check dependencies
chmod +x scripts/setup.sh
./scripts/setup.sh
```

## Step 2: Start the System

```bash
docker compose up --build
```

This will:
- Start PostgreSQL database
- Start FastAPI backend (port 8000)
- Start Next.js frontend (port 3000)

Wait for all services to show "ready" in logs (~30 seconds first time).

## Step 3: Verify

Open [http://localhost:3000](http://localhost:3000)

You should see the AI Tutor home page.

## Step 4: Upload a Deck

1. Click "Choose a file"
2. Select a PPTX or PDF (test with a small 3-5 slide deck)
3. Click "Upload & Start"
4. Wait for rendering (~10 seconds)
5. You'll be redirected to the deck player

## Step 5: Experience the Lecture

1. Click "▶️ Start Lecture"
2. Watch as the system:
   - Navigates through slides
   - Highlights regions
   - Displays captions
3. Try pausing with "⏸️ Pause"
4. Try asking a question:
   - Type in "Ask a Question" box
   - Click "❓ Ask"
   - Watch the answer get inserted

## Troubleshooting

### "Connection refused" errors

Wait 30 more seconds. Services may still be starting.

### Upload fails with "Missing dependencies"

The API container should include all dependencies. Try rebuilding:

```bash
docker compose down
docker compose build --no-cache api
docker compose up
```

### Port already in use

Something is using port 3000, 5432, or 8000. Either:
- Stop the conflicting service
- Edit `docker-compose.yml` to use different ports

### Slides not rendering

Check API logs:

```bash
docker compose logs api
```

Look for errors in the rendering pipeline.

## Next Steps

- Read [ARCHITECTURE.md](ARCHITECTURE.md) to understand the system
- Read [VERIFICATION.md](VERIFICATION.md) for comprehensive testing
- Check [README.md](README.md) for full documentation
- Explore the API at [http://localhost:8000/docs](http://localhost:8000/docs)

## Quick Commands

```bash
# View logs
docker compose logs -f

# Stop system
docker compose down

# Restart
docker compose restart

# Clean everything (removes data!)
docker compose down -v
```

## Demo Flow Script

Want to demo the system? Follow this flow:

1. **Home Page** - "This is the AI Tutor upload page"
2. **Upload** - "I'll upload a sample presentation"
3. **Wait** - "The system is rendering slides to images"
4. **Deck Page** - "Here's our interactive player"
5. **Start** - "Click Start to begin the automated lecture"
6. **Narration** - "Notice the captions and highlights"
7. **Question** - "I can interrupt anytime to ask questions"
8. **Ask** - Type: "Can you explain this in more detail?"
9. **Answer** - "The system pauses, provides an answer, then continues"
10. **Events** - "All interactions are logged to PostgreSQL for analytics"

## Sample Test Files

Don't have a deck handy? Create a simple one:

**PowerPoint:**
- Open PowerPoint
- Create 3-5 slides with titles
- Save as PPTX
- Upload

**PDF:**
- Use any PDF with multiple pages
- Upload directly

## Getting Help

If you encounter issues:

1. Check logs: `docker compose logs`
2. Review [README.md](README.md) troubleshooting section
3. Check [VERIFICATION.md](VERIFICATION.md) checklist
4. Open a GitHub issue with logs

## Success Criteria

✅ Home page loads  
✅ File uploads successfully  
✅ Deck player shows slides  
✅ Playback runs smoothly  
✅ Questions get answered  
✅ No errors in console  

If all above pass, you're good to go! 🎉

