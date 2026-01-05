FROM python:3.11-slim

# Install system dependencies for document rendering
RUN apt-get update && apt-get install -y \
    libreoffice \
    poppler-utils \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Copy shared schema and models
COPY packages/shared/models.py /app/shared/models.py
COPY packages/shared/step-schema.json /app/shared/step-schema.json

# Copy API code
COPY apps/api/pyproject.toml /app/
COPY apps/api/main.py /app/
COPY apps/api/database.py /app/
COPY apps/api/renderer.py /app/
COPY apps/api/planner.py /app/

# Install Python dependencies
RUN pip install --no-cache-dir -e .

# Create storage directory
RUN mkdir -p /app/storage

EXPOSE 8000

CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000", "--reload"]

