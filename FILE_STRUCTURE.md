# Complete Project Structure

```
analytics-backend/
│
├── 📄 package.json                  # Node.js dependencies and scripts
├── 📄 .env                          # Environment variables (gitignored)
├── 📄 .env.example                  # Environment variables template
├── 📄 .gitignore                    # Git ignore rules
│
├── 🐳 docker-compose.yml            # Full stack orchestration (5 services)
├── 🐳 Dockerfile                    # Container image definition
│
├── 📚 README.md                     # Main documentation (comprehensive)
├── 📚 QUICKSTART.md                 # 5-minute setup guide
├── 📚 ARCHITECTURE.md               # Design decisions & rationale
├── 📚 API_EXAMPLES.md               # 30+ curl examples
├── 📚 PROJECT_SUMMARY.md            # This project overview
│
├── 🧪 test-system.sh                # Automated test script (Linux/Mac)
├── 🧪 test-system.ps1               # Automated test script (Windows)
│
├── 🔧 init-git.sh                   # Git initialization script (Linux/Mac)
├── 🔧 init-git.ps1                  # Git initialization script (Windows)
│
└── 📁 src/                          # Source code
    │
    ├── 📁 database/                 # Database layer
    │   ├── pool.js                  # PostgreSQL connection pool
    │   └── init.js                  # Database initialization & schema creation
    │
    ├── 📁 queue/                    # Queue layer
    │   └── redis-queue.js           # Redis queue client (enqueue/dequeue)
    │
    ├── 📁 validators/               # Validation layer
    │   └── event-validator.js       # Joi schemas for event validation
    │
    └── 📁 services/                 # Service implementations
        │
        ├── 📁 ingestion/            # Service 1: Fast Ingestion API
        │   └── server.js            # Express server (POST /event)
        │
        ├── 📁 processor/            # Service 2: Background Processor
        │   ├── event-processor.js   # Event processing logic
        │   └── worker.js            # Worker entry point
        │
        └── 📁 reporting/            # Service 3: Reporting API
            └── server.js            # Express server (GET /stats)
```

## File Descriptions

### Configuration Files

| File | Purpose | Lines |
|------|---------|-------|
| `package.json` | NPM dependencies & run scripts | ~30 |
| `.env` | Environment configuration (local) | ~15 |
| `.env.example` | Environment template (committed) | ~15 |
| `.gitignore` | Git ignore patterns | ~6 |

### Docker Files

| File | Purpose | Lines |
|------|---------|-------|
| `docker-compose.yml` | Orchestrates 5 containers (postgres, redis, 3 services) | ~90 |
| `Dockerfile` | Node.js container image | ~15 |

### Documentation Files

| File | Purpose | Lines |
|------|---------|-------|
| `README.md` | Complete documentation with setup & usage | ~600 |
| `QUICKSTART.md` | Fast 5-minute setup guide | ~80 |
| `ARCHITECTURE.md` | Design decisions & alternatives | ~300 |
| `API_EXAMPLES.md` | Comprehensive API examples | ~400 |
| `PROJECT_SUMMARY.md` | Project overview & highlights | ~250 |

### Testing Scripts

| File | Purpose | Lines |
|------|---------|-------|
| `test-system.sh` | Bash test script | ~60 |
| `test-system.ps1` | PowerShell test script | ~60 |

### Source Code Files

#### Database Layer
| File | Purpose | Lines |
|------|---------|-------|
| `src/database/pool.js` | PostgreSQL connection pool config | ~20 |
| `src/database/init.js` | Schema creation & initialization | ~150 |

#### Queue Layer
| File | Purpose | Lines |
|------|---------|-------|
| `src/queue/redis-queue.js` | Redis queue wrapper (RPUSH/LPOP) | ~70 |

#### Validation Layer
| File | Purpose | Lines |
|------|---------|-------|
| `src/validators/event-validator.js` | Joi validation schemas | ~20 |

#### Ingestion Service
| File | Purpose | Lines |
|------|---------|-------|
| `src/services/ingestion/server.js` | Fast ingestion API (POST /event) | ~70 |

#### Processor Service
| File | Purpose | Lines |
|------|---------|-------|
| `src/services/processor/event-processor.js` | Batch processing logic | ~120 |
| `src/services/processor/worker.js` | Worker entry point | ~40 |

#### Reporting Service
| File | Purpose | Lines |
|------|---------|-------|
| `src/services/reporting/server.js` | Stats API (GET /stats) | ~130 |

## Total Project Stats

- **Total Files:** 24 files
- **Source Code Files:** 8 JavaScript files
- **Configuration Files:** 4 files
- **Documentation Files:** 5 markdown files
- **Docker Files:** 2 files
- **Test Scripts:** 2 files
- **Utility Scripts:** 2 files
- **Total Lines of Code:** ~1,500 lines

## Service Breakdown

### Service 1: Ingestion API
- **Entry Point:** `src/services/ingestion/server.js`
- **Port:** 3001
- **Endpoint:** `POST /event`
- **Dependencies:** 
  - Redis queue
  - Event validator
- **Response Time:** 1-3ms

### Service 2: Background Processor
- **Entry Point:** `src/services/processor/worker.js`
- **No Port:** (Background worker)
- **Dependencies:**
  - Redis queue
  - PostgreSQL database
  - Event processor logic
- **Processing:** 50 events/batch

### Service 3: Reporting API
- **Entry Point:** `src/services/reporting/server.js`
- **Port:** 3002
- **Endpoints:** 
  - `GET /stats`
  - `GET /stats/range`
- **Dependencies:**
  - PostgreSQL database
- **Query Time:** 1-10ms

## Docker Services

1. **postgres** - PostgreSQL 15 Alpine (port 5432)
2. **redis** - Redis 7 Alpine (port 6379)
3. **ingestion** - Ingestion API (port 3001)
4. **processor** - Background Worker (no port)
5. **reporting** - Reporting API (port 3002)

## Key Design Patterns Used

1. **Queue-Based Architecture** - Decouples ingestion from processing
2. **Connection Pooling** - Efficient database connection reuse
3. **Batch Processing** - Process multiple events together
4. **Pre-Aggregation** - Compute stats during write, not read
5. **Service Separation** - Each service has single responsibility
6. **Environment Configuration** - 12-factor app principles
7. **Graceful Shutdown** - Proper cleanup on termination

## Development Commands

```bash
# Install dependencies
npm install

# Run individual services
npm run ingestion     # Start Ingestion API
npm run processor     # Start Background Processor
npm run reporting     # Start Reporting API

# Initialize database
npm run init:db

# Development mode (auto-reload)
npm run dev:ingestion
npm run dev:processor
npm run dev:reporting
```

## Docker Commands

```bash
# Start all services
docker-compose up

# Start in background
docker-compose up -d

# View logs
docker-compose logs -f

# Stop all services
docker-compose down

# Rebuild and start
docker-compose up --build

# Initialize database
docker-compose exec ingestion npm run init:db
```

## API Endpoints

### Ingestion API (Port 3001)
- `POST /event` - Submit analytics event
- `GET /health` - Health check

### Reporting API (Port 3002)
- `GET /stats?site_id=X&date=Y` - Get daily stats
- `GET /stats/range?site_id=X&start_date=Y&end_date=Z` - Get date range stats
- `GET /health` - Health check

## Database Tables

1. **events** (Raw event storage)
   - Columns: id, site_id, event_type, path, user_id, timestamp, created_at
   - Indexes: site_id+timestamp, site_id+date, user_id

2. **daily_stats** (Aggregated daily statistics)
   - Columns: id, site_id, date, total_views, unique_users, updated_at
   - Indexes: site_id+date
   - Constraint: UNIQUE(site_id, date)

3. **path_stats** (Path-level statistics)
   - Columns: id, site_id, date, path, views, updated_at
   - Indexes: site_id+date
   - Constraint: UNIQUE(site_id, date, path)

## Dependencies

### Production Dependencies
- `express` - Web framework
- `pg` - PostgreSQL client
- `redis` - Redis client
- `dotenv` - Environment variable loader
- `joi` - Data validation

### Development Dependencies
- `nodemon` - Auto-reload during development

---

**This project structure provides a clean, maintainable, and scalable solution for high-performance analytics event capture.**
