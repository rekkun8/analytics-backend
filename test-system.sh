#!/bin/bash

# Script to test the analytics system

BASE_URL_INGESTION="http://localhost:3001"
BASE_URL_REPORTING="http://localhost:3002"

echo "Testing Analytics System..."
echo "=========================="
echo ""

# Test 1: Health check - Ingestion
echo "1. Testing Ingestion API health..."
curl -s "${BASE_URL_INGESTION}/health" | jq .
echo ""

# Test 2: Health check - Reporting
echo "2. Testing Reporting API health..."
curl -s "${BASE_URL_REPORTING}/health" | jq .
echo ""

# Test 3: Send test events
echo "3. Sending test events..."

SITE_ID="site-abc-123"
CURRENT_DATE=$(date -u +"%Y-%m-%dT%H:%M:%SZ")

# Event 1
curl -s -X POST "${BASE_URL_INGESTION}/event" \
  -H "Content-Type: application/json" \
  -d "{
    \"site_id\": \"${SITE_ID}\",
    \"event_type\": \"page_view\",
    \"path\": \"/pricing\",
    \"user_id\": \"user-xyz-789\",
    \"timestamp\": \"${CURRENT_DATE}\"
  }" | jq .

# Event 2
curl -s -X POST "${BASE_URL_INGESTION}/event" \
  -H "Content-Type: application/json" \
  -d "{
    \"site_id\": \"${SITE_ID}\",
    \"event_type\": \"page_view\",
    \"path\": \"/blog/post-1\",
    \"user_id\": \"user-abc-456\",
    \"timestamp\": \"${CURRENT_DATE}\"
  }" | jq .

# Event 3
curl -s -X POST "${BASE_URL_INGESTION}/event" \
  -H "Content-Type: application/json" \
  -d "{
    \"site_id\": \"${SITE_ID}\",
    \"event_type\": \"page_view\",
    \"path\": \"/\",
    \"user_id\": \"user-def-123\",
    \"timestamp\": \"${CURRENT_DATE}\"
  }" | jq .

echo ""
echo "Waiting 5 seconds for events to be processed..."
sleep 5

# Test 4: Get stats
echo ""
echo "4. Retrieving stats..."
TODAY=$(date -u +"%Y-%m-%d")
curl -s "${BASE_URL_REPORTING}/stats?site_id=${SITE_ID}&date=${TODAY}" | jq .

echo ""
echo "=========================="
echo "Testing complete!"
