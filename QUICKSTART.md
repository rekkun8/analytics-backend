# Quick Start Guide

## Fastest Way to Get Started

### Using Docker (5 minutes)

1. **Start the system:**
   ```bash
   docker-compose up --build
   ```

2. **In a new terminal, initialize the database:**
   ```bash
   docker-compose exec ingestion npm run init:db
   ```

3. **Send a test event:**
   ```bash
   curl -X POST http://localhost:3001/event \
     -H "Content-Type: application/json" \
     -d '{
       "site_id": "my-site",
       "event_type": "page_view",
       "path": "/home",
       "user_id": "user-123",
       "timestamp": "2025-11-13T10:00:00Z"
     }'
   ```

4. **Wait 2-3 seconds, then check stats:**
   ```bash
   curl "http://localhost:3002/stats?site_id=my-site&date=2025-11-13"
   ```

That's it! 🎉

## Windows PowerShell Quick Start

```powershell
# Start services
docker-compose up --build

# In new terminal - Initialize database
docker-compose exec ingestion npm run init:db

# Send test event
$event = @{
    site_id = "my-site"
    event_type = "page_view"
    path = "/home"
    user_id = "user-123"
    timestamp = "2025-11-13T10:00:00Z"
} | ConvertTo-Json

Invoke-RestMethod -Uri "http://localhost:3001/event" -Method Post -Body $event -ContentType "application/json"

# Wait a moment
Start-Sleep -Seconds 3

# Get stats
Invoke-RestMethod -Uri "http://localhost:3002/stats?site_id=my-site&date=2025-11-13"
```

## Key URLs

- **Ingestion API:** http://localhost:3001/event
- **Reporting API:** http://localhost:3002/stats
- **Ingestion Health:** http://localhost:3001/health
- **Reporting Health:** http://localhost:3002/health

## Common Issues

**"Connection refused"**
- Wait 10-15 seconds for services to fully start
- Check: `docker-compose ps` to see service status

**"No stats returned"**
- Events need 2-5 seconds to process
- Check processor logs: `docker-compose logs processor`

**"Database error"**
- Make sure you ran `docker-compose exec ingestion npm run init:db`
