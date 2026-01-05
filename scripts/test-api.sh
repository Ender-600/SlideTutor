#!/bin/bash

# Quick API smoke test script

set -e

API_URL="${API_URL:-http://localhost:8000}"

echo "🧪 Testing API at $API_URL"
echo "=========================="
echo ""

# Test health endpoint
echo "1. Testing /health..."
HEALTH_RESPONSE=$(curl -s "$API_URL/health")
echo "Response: $HEALTH_RESPONSE"

if echo "$HEALTH_RESPONSE" | grep -q '"status":"ok"'; then
    echo "✅ Health check passed"
else
    echo "❌ Health check failed"
    exit 1
fi

echo ""
echo "2. Checking dependencies..."
if echo "$HEALTH_RESPONSE" | grep -q '"available":true'; then
    echo "✅ Rendering dependencies available"
else
    echo "⚠️  Warning: Some rendering dependencies are missing"
    echo "   Document upload may fail. See README for installation."
fi

echo ""
echo "3. Testing OpenAPI docs..."
DOCS_STATUS=$(curl -s -o /dev/null -w "%{http_code}" "$API_URL/docs")
if [ "$DOCS_STATUS" = "200" ]; then
    echo "✅ OpenAPI docs accessible at $API_URL/docs"
else
    echo "❌ OpenAPI docs failed (HTTP $DOCS_STATUS)"
    exit 1
fi

echo ""
echo "✅ API tests passed!"
echo "   Visit $API_URL/docs for interactive documentation"

