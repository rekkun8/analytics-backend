# API Examples

This file contains example curl commands for testing the Analytics Backend Service.

## Ingestion API Examples

### Basic Event Submission

```bash
# Simple page view event
curl -X POST http://localhost:3001/event \
  -H "Content-Type: application/json" \
  -d '{
    "site_id": "site-abc-123",
    "event_type": "page_view",
    "path": "/pricing",
    "user_id": "user-xyz-789",
    "timestamp": "2025-11-12T19:30:01Z"
  }'
```

### Event Without Optional Fields

```bash
# Minimal event (only required fields)
curl -X POST http://localhost:3001/event \
  -H "Content-Type: application/json" \
  -d '{
    "site_id": "site-abc-123",
    "event_type": "page_view",
    "timestamp": "2025-11-12T19:30:01Z"
  }'
```

### Multiple Events for Testing

```bash
# Event 1: Homepage view
curl -X POST http://localhost:3001/event \
  -H "Content-Type: application/json" \
  -d '{
    "site_id": "site-demo-001",
    "event_type": "page_view",
    "path": "/",
    "user_id": "user-001",
    "timestamp": "2025-11-13T10:00:00Z"
  }'

# Event 2: Pricing page view
curl -X POST http://localhost:3001/event \
  -H "Content-Type: application/json" \
  -d '{
    "site_id": "site-demo-001",
    "event_type": "page_view",
    "path": "/pricing",
    "user_id": "user-002",
    "timestamp": "2025-11-13T10:05:00Z"
  }'

# Event 3: Blog post view
curl -X POST http://localhost:3001/event \
  -H "Content-Type: application/json" \
  -d '{
    "site_id": "site-demo-001",
    "event_type": "page_view",
    "path": "/blog/getting-started",
    "user_id": "user-003",
    "timestamp": "2025-11-13T10:10:00Z"
  }'

# Event 4: Another pricing view (same user as event 2)
curl -X POST http://localhost:3001/event \
  -H "Content-Type: application/json" \
  -d '{
    "site_id": "site-demo-001",
    "event_type": "page_view",
    "path": "/pricing",
    "user_id": "user-002",
    "timestamp": "2025-11-13T10:15:00Z"
  }'

# Event 5: Homepage view (different user)
curl -X POST http://localhost:3001/event \
  -H "Content-Type: application/json" \
  -d '{
    "site_id": "site-demo-001",
    "event_type": "page_view",
    "path": "/",
    "user_id": "user-004",
    "timestamp": "2025-11-13T10:20:00Z"
  }'
```

### Error Cases

```bash
# Missing required field (site_id)
curl -X POST http://localhost:3001/event \
  -H "Content-Type: application/json" \
  -d '{
    "event_type": "page_view",
    "timestamp": "2025-11-12T19:30:01Z"
  }'
# Expected: 400 error with validation message

# Missing required field (event_type)
curl -X POST http://localhost:3001/event \
  -H "Content-Type: application/json" \
  -d '{
    "site_id": "site-abc-123",
    "timestamp": "2025-11-12T19:30:01Z"
  }'
# Expected: 400 error with validation message

# Invalid timestamp format
curl -X POST http://localhost:3001/event \
  -H "Content-Type: application/json" \
  -d '{
    "site_id": "site-abc-123",
    "event_type": "page_view",
    "timestamp": "not-a-date"
  }'
# Expected: 400 error with validation message
```

### Health Check

```bash
# Check if Ingestion API is running
curl http://localhost:3001/health
# Expected: {"status":"ok","service":"ingestion"}
```

---

## Reporting API Examples

### Basic Stats Query

```bash
# Get stats for a specific site and date
curl "http://localhost:3002/stats?site_id=site-abc-123&date=2025-11-12"
```

### Current Day Stats

```bash
# Get stats for today (date parameter optional)
curl "http://localhost:3002/stats?site_id=site-abc-123"
```

### Different Sites

```bash
# Stats for site 1
curl "http://localhost:3002/stats?site_id=site-demo-001&date=2025-11-13"

# Stats for site 2
curl "http://localhost:3002/stats?site_id=site-xyz-999&date=2025-11-13"
```

### Date Range Query (Bonus Endpoint)

```bash
# Get stats for a week
curl "http://localhost:3002/stats/range?site_id=site-abc-123&start_date=2025-11-06&end_date=2025-11-12"

# Get stats for a month
curl "http://localhost:3002/stats/range?site_id=site-abc-123&start_date=2025-10-01&end_date=2025-10-31"
```

### Error Cases

```bash
# Missing required parameter (site_id)
curl "http://localhost:3002/stats?date=2025-11-12"
# Expected: 400 error

# Invalid date format
curl "http://localhost:3002/stats?site_id=site-abc-123&date=2025-13-45"
# Expected: 400 error
```

### Health Check

```bash
# Check if Reporting API is running
curl http://localhost:3002/health
# Expected: {"status":"ok","service":"reporting"}
```

---

## Complete Testing Workflow

```bash
# 1. Send multiple events
echo "Sending events..."

curl -X POST http://localhost:3001/event \
  -H "Content-Type: application/json" \
  -d '{
    "site_id": "test-site",
    "event_type": "page_view",
    "path": "/home",
    "user_id": "user-1",
    "timestamp": "2025-11-13T12:00:00Z"
  }'

curl -X POST http://localhost:3001/event \
  -H "Content-Type: application/json" \
  -d '{
    "site_id": "test-site",
    "event_type": "page_view",
    "path": "/about",
    "user_id": "user-2",
    "timestamp": "2025-11-13T12:01:00Z"
  }'

curl -X POST http://localhost:3001/event \
  -H "Content-Type: application/json" \
  -d '{
    "site_id": "test-site",
    "event_type": "page_view",
    "path": "/home",
    "user_id": "user-1",
    "timestamp": "2025-11-13T12:02:00Z"
  }'

# 2. Wait for processing
echo "Waiting for events to be processed..."
sleep 5

# 3. Get stats
echo "Retrieving stats..."
curl "http://localhost:3002/stats?site_id=test-site&date=2025-11-13"

# Expected output:
# {
#   "site_id": "test-site",
#   "date": "2025-11-13",
#   "total_views": 3,
#   "unique_users": 2,
#   "top_paths": [
#     { "path": "/home", "views": 2 },
#     { "path": "/about", "views": 1 }
#   ]
# }
```

---

## PowerShell Examples

### Send Event

```powershell
$event = @{
    site_id = "site-abc-123"
    event_type = "page_view"
    path = "/pricing"
    user_id = "user-xyz-789"
    timestamp = "2025-11-12T19:30:01Z"
} | ConvertTo-Json

Invoke-RestMethod -Uri "http://localhost:3001/event" -Method Post -Body $event -ContentType "application/json"
```

### Get Stats

```powershell
Invoke-RestMethod -Uri "http://localhost:3002/stats?site_id=site-abc-123&date=2025-11-12" | ConvertTo-Json -Depth 10
```

### Send Multiple Events

```powershell
# Array of events
$events = @(
    @{
        site_id = "demo-site"
        event_type = "page_view"
        path = "/"
        user_id = "user-1"
        timestamp = (Get-Date).ToUniversalTime().ToString("yyyy-MM-ddTHH:mm:ssZ")
    },
    @{
        site_id = "demo-site"
        event_type = "page_view"
        path = "/pricing"
        user_id = "user-2"
        timestamp = (Get-Date).ToUniversalTime().ToString("yyyy-MM-ddTHH:mm:ssZ")
    }
)

# Send each event
foreach ($event in $events) {
    $json = $event | ConvertTo-Json
    Invoke-RestMethod -Uri "http://localhost:3001/event" -Method Post -Body $json -ContentType "application/json"
}

# Wait and get stats
Start-Sleep -Seconds 5
$today = (Get-Date).ToString("yyyy-MM-dd")
Invoke-RestMethod -Uri "http://localhost:3002/stats?site_id=demo-site&date=$today" | ConvertTo-Json -Depth 10
```

---

## Using with jq (Pretty JSON)

If you have `jq` installed, you can format the responses:

```bash
# Pretty print stats
curl "http://localhost:3002/stats?site_id=site-abc-123&date=2025-11-12" | jq .

# Extract specific fields
curl "http://localhost:3002/stats?site_id=site-abc-123&date=2025-11-12" | jq '.total_views'

# Get just the top paths
curl "http://localhost:3002/stats?site_id=site-abc-123&date=2025-11-12" | jq '.top_paths'
```

---

## Load Testing

Generate many events quickly:

```bash
# Bash loop to send 100 events
for i in {1..100}; do
  curl -X POST http://localhost:3001/event \
    -H "Content-Type: application/json" \
    -d "{
      \"site_id\": \"load-test\",
      \"event_type\": \"page_view\",
      \"path\": \"/page-$i\",
      \"user_id\": \"user-$((RANDOM % 50))\",
      \"timestamp\": \"$(date -u +%Y-%m-%dT%H:%M:%SZ)\"
    }" &
done

# Wait for all to complete
wait

echo "Sent 100 events"
```

PowerShell version:

```powershell
# Send 100 events in parallel
1..100 | ForEach-Object -Parallel {
    $event = @{
        site_id = "load-test"
        event_type = "page_view"
        path = "/page-$_"
        user_id = "user-$(Get-Random -Maximum 50)"
        timestamp = (Get-Date).ToUniversalTime().ToString("yyyy-MM-ddTHH:mm:ssZ")
    } | ConvertTo-Json

    Invoke-RestMethod -Uri "http://localhost:3001/event" -Method Post -Body $event -ContentType "application/json"
} -ThrottleLimit 10

Write-Host "Sent 100 events"
```
