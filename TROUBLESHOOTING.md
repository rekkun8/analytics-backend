# Troubleshooting Guide

Common issues and their solutions when running the Analytics Backend Service.

## Table of Contents
- [Docker Issues](#docker-issues)
- [Database Issues](#database-issues)
- [Redis Issues](#redis-issues)
- [API Issues](#api-issues)
- [Processing Issues](#processing-issues)
- [Performance Issues](#performance-issues)

---

## Docker Issues

### Issue: "Cannot connect to Docker daemon"

**Symptoms:**
```
Cannot connect to the Docker daemon at unix:///var/run/docker.sock
```

**Solution:**
1. Make sure Docker Desktop is running
2. On Windows, check Docker Desktop in system tray
3. On Linux, start Docker service: `sudo systemctl start docker`

---

### Issue: "Port already in use"

**Symptoms:**
```
Error starting userland proxy: listen tcp 0.0.0.0:3001: bind: address already in use
```

**Solution:**

**Option 1: Stop the conflicting process**
```powershell
# Windows - Find what's using the port
netstat -ano | findstr :3001

# Kill the process (replace PID)
taskkill /PID <PID> /F
```

```bash
# Linux/Mac - Find and kill
lsof -ti:3001 | xargs kill -9
```

**Option 2: Change the port in docker-compose.yml**
```yaml
ports:
  - "3011:3001"  # Use 3011 externally instead
```

---

### Issue: "Container exits immediately"

**Symptoms:**
```
Container analytics_ingestion exited with code 1
```

**Solution:**
```bash
# Check container logs
docker-compose logs ingestion

# Common causes:
# 1. Database not ready - wait 10-15 seconds
# 2. Missing environment variables - check .env file
# 3. Code error - check logs for stack trace
```

---

## Database Issues

### Issue: "Database not initialized"

**Symptoms:**
```
Error: relation "events" does not exist
```

**Solution:**
```bash
# Initialize the database
docker-compose exec ingestion npm run init:db

# Or if running locally
npm run init:db
```

---

### Issue: "Connection refused to PostgreSQL"

**Symptoms:**
```
Error: connect ECONNREFUSED 127.0.0.1:5432
```

**Solution:**
1. Make sure PostgreSQL container is running:
   ```bash
   docker-compose ps
   ```

2. Check PostgreSQL logs:
   ```bash
   docker-compose logs postgres
   ```

3. Verify PostgreSQL is healthy:
   ```bash
   docker-compose exec postgres pg_isready -U analytics_user
   ```

4. If running locally, ensure PostgreSQL service is started

---

### Issue: "Authentication failed for user"

**Symptoms:**
```
Error: password authentication failed for user "analytics_user"
```

**Solution:**
1. Check `.env` file has correct credentials
2. If using Docker, recreate containers:
   ```bash
   docker-compose down -v  # -v removes volumes
   docker-compose up --build
   ```

3. Re-initialize database:
   ```bash
   docker-compose exec ingestion npm run init:db
   ```

---

## Redis Issues

### Issue: "Redis connection refused"

**Symptoms:**
```
Error: connect ECONNREFUSED 127.0.0.1:6379
```

**Solution:**
1. Check Redis is running:
   ```bash
   docker-compose ps redis
   ```

2. Test Redis connection:
   ```bash
   docker-compose exec redis redis-cli ping
   # Should return: PONG
   ```

3. Restart Redis container:
   ```bash
   docker-compose restart redis
   ```

---

### Issue: "Redis queue growing indefinitely"

**Symptoms:**
- Events not being processed
- Queue length keeps increasing

**Solution:**
1. Check processor is running:
   ```bash
   docker-compose ps processor
   ```

2. Check processor logs:
   ```bash
   docker-compose logs processor
   ```

3. Check queue length:
   ```bash
   docker-compose exec redis redis-cli LLEN analytics_events
   ```

4. Restart processor:
   ```bash
   docker-compose restart processor
   ```

---

## API Issues

### Issue: "Cannot POST /event - 404"

**Symptoms:**
```
{"error": "Cannot POST /event"}
```

**Solution:**
1. Check you're using the correct URL:
   - Ingestion: `http://localhost:3001/event`
   - NOT: `http://localhost:3002/event`

2. Verify ingestion service is running:
   ```bash
   curl http://localhost:3001/health
   ```

---

### Issue: "400 Bad Request - Validation Error"

**Symptoms:**
```json
{
  "success": false,
  "error": "\"site_id\" is required"
}
```

**Solution:**
Check your request has all required fields:
```json
{
  "site_id": "required-string",
  "event_type": "required-string",
  "timestamp": "required-ISO-8601-date"
}
```

Example valid timestamp: `"2025-11-13T10:00:00Z"`

---

### Issue: "Stats returning zeros"

**Symptoms:**
```json
{
  "total_views": 0,
  "unique_users": 0,
  "top_paths": []
}
```

**Solution:**
1. **Check you're using the correct date:**
   ```bash
   # Use the date from your event timestamps
   curl "http://localhost:3002/stats?site_id=my-site&date=2025-11-13"
   ```

2. **Wait for processing:**
   - Events take 2-5 seconds to process
   - Check processor logs:
     ```bash
     docker-compose logs processor
     ```

3. **Verify events were sent:**
   ```bash
   # Check raw events in database
   docker-compose exec postgres psql -U analytics_user -d analytics_db -c \
     "SELECT COUNT(*) FROM events WHERE site_id='my-site';"
   ```

4. **Check the queue:**
   ```bash
   docker-compose exec redis redis-cli LLEN analytics_events
   # If > 0, events are waiting to be processed
   ```

---

## Processing Issues

### Issue: "Events stuck in queue"

**Symptoms:**
- Queue has items but stats not updating
- Processor logs show no activity

**Solution:**
1. Restart processor:
   ```bash
   docker-compose restart processor
   ```

2. Check processor can connect to database:
   ```bash
   docker-compose logs processor | grep -i error
   ```

3. Check database is accepting connections:
   ```bash
   docker-compose exec postgres pg_isready
   ```

---

### Issue: "Processor errors - database write failures"

**Symptoms:**
```
Error processing event: relation "events" does not exist
```

**Solution:**
```bash
# Initialize database schema
docker-compose exec ingestion npm run init:db

# Restart processor
docker-compose restart processor
```

---

## Performance Issues

### Issue: "Slow ingestion responses"

**Symptoms:**
- POST /event taking > 100ms
- Timeouts on event submission

**Solution:**
1. **Check Redis connection:**
   ```bash
   docker-compose exec redis redis-cli ping
   ```

2. **Check Docker resource limits:**
   - Increase memory allocation in Docker Desktop
   - Recommended: 4GB+ RAM

3. **Monitor container resources:**
   ```bash
   docker stats
   ```

4. **Check network latency:**
   - If using remote Docker host, latency will increase
   - Use local Docker for best performance

---

### Issue: "Database queries are slow"

**Symptoms:**
- GET /stats taking > 1 second
- Reports timing out

**Solution:**
1. **Verify indexes exist:**
   ```bash
   docker-compose exec postgres psql -U analytics_user -d analytics_db -c \
     "SELECT tablename, indexname FROM pg_indexes WHERE schemaname='public';"
   ```

2. **Recreate indexes if missing:**
   ```bash
   docker-compose exec ingestion npm run init:db
   ```

3. **Check database size:**
   ```bash
   docker-compose exec postgres psql -U analytics_user -d analytics_db -c \
     "SELECT pg_size_pretty(pg_database_size('analytics_db'));"
   ```

---

## Development Issues

### Issue: "Module not found errors"

**Symptoms:**
```
Error: Cannot find module 'express'
```

**Solution:**
```bash
# Install dependencies
npm install

# If using Docker, rebuild
docker-compose up --build
```

---

### Issue: "Environment variables not loading"

**Symptoms:**
```
Error: DB_HOST is undefined
```

**Solution:**
1. Create `.env` file from template:
   ```bash
   cp .env.example .env
   ```

2. If using Docker, restart containers:
   ```bash
   docker-compose down
   docker-compose up
   ```

---

## Debugging Commands

### Check all services are running:
```bash
docker-compose ps
```

### View logs for all services:
```bash
docker-compose logs -f
```

### View logs for specific service:
```bash
docker-compose logs -f ingestion
docker-compose logs -f processor
docker-compose logs -f reporting
```

### Check database contents:
```bash
# Total events
docker-compose exec postgres psql -U analytics_user -d analytics_db -c \
  "SELECT COUNT(*) FROM events;"

# Events by site
docker-compose exec postgres psql -U analytics_user -d analytics_db -c \
  "SELECT site_id, COUNT(*) FROM events GROUP BY site_id;"

# Daily stats
docker-compose exec postgres psql -U analytics_user -d analytics_db -c \
  "SELECT * FROM daily_stats ORDER BY date DESC LIMIT 5;"
```

### Check Redis queue:
```bash
# Queue length
docker-compose exec redis redis-cli LLEN analytics_events

# Peek at queue (without removing)
docker-compose exec redis redis-cli LRANGE analytics_events 0 5
```

### Test connectivity:
```bash
# Test Ingestion API
curl http://localhost:3001/health

# Test Reporting API
curl http://localhost:3002/health

# Test PostgreSQL
docker-compose exec postgres pg_isready -U analytics_user

# Test Redis
docker-compose exec redis redis-cli ping
```

---

## Complete Reset

If all else fails, reset everything:

```bash
# Stop and remove all containers, volumes, and networks
docker-compose down -v

# Remove any orphaned containers
docker-compose down --remove-orphans

# Rebuild and start fresh
docker-compose up --build

# Initialize database
docker-compose exec ingestion npm run init:db

# Test
curl http://localhost:3001/health
curl http://localhost:3002/health
```

---

## Getting Help

If you're still experiencing issues:

1. **Check the logs:**
   ```bash
   docker-compose logs > logs.txt
   ```

2. **Verify versions:**
   ```bash
   docker --version
   docker-compose --version
   node --version
   ```

3. **Check system resources:**
   ```bash
   docker stats
   ```

4. **Review documentation:**
   - README.md - Complete setup guide
   - QUICKSTART.md - Fast setup
   - ARCHITECTURE.md - Design decisions

---

## Common Mistakes

❌ **Forgot to initialize database**
```bash
docker-compose exec ingestion npm run init:db
```

❌ **Using wrong port for ingestion**
- Ingestion is port 3001, not 3002

❌ **Not waiting for events to process**
- Events take 2-5 seconds to appear in stats

❌ **Wrong date format in stats query**
- Use YYYY-MM-DD format (e.g., 2025-11-13)

❌ **Not giving Docker enough resources**
- Increase memory in Docker Desktop settings

❌ **Services not fully started**
- Wait 10-15 seconds after `docker-compose up`
