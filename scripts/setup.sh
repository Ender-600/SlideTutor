#!/bin/bash

# AI Tutor - Setup Script
# Prepares the environment for first run

set -e

echo "🚀 AI Tutor - Setup Script"
echo "=========================="
echo ""

# Check for Docker
if ! command -v docker &> /dev/null; then
    echo "❌ Docker is not installed. Please install Docker first."
    exit 1
fi

echo "✅ Docker found"

# Check for Docker Compose
if ! docker compose version &> /dev/null; then
    echo "❌ Docker Compose is not installed. Please install Docker Compose first."
    exit 1
fi

echo "✅ Docker Compose found"

# Create storage directories
echo ""
echo "📁 Creating storage directories..."
mkdir -p apps/api/storage
echo "✅ Storage directories created"

# Check if Docker daemon is running
if ! docker info &> /dev/null; then
    echo ""
    echo "❌ Docker daemon is not running. Please start Docker."
    exit 1
fi

echo "✅ Docker daemon is running"

echo ""
echo "🎉 Setup complete!"
echo ""
echo "To start the system, run:"
echo "  docker compose up --build"
echo ""
echo "Then visit http://localhost:3000"

