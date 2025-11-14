# High-Performance Analytics Backend Service

A scalable backend service for capturing and analyzing website analytics events with an emphasis on ultra-fast ingestion and efficient data processing.

## Table of Contents

- [Architecture Overview](#architecture-overview)
- [Architecture Decisions](#architecture-decisions)
- [Database Schema](#database-schema)
- [Prerequisites](#prerequisites)
- [Setup Instructions](#setup-instructions)
- [API Usage](#api-usage)
- [Testing](#testing)
- [System Components](#system-components)
- [Performance Considerations](#performance-considerations)

---

## Architecture Overview

This system consists of three main services that work together:

```
┌──────────────┐
│   Client     │
└──────┬───────┘
       │
       ▼
┌──────────────────────┐
│  Ingestion API       │ (Service 1)
│  Port: 3001          │
│  POST /event         │
└──────┬───────────────┘
       │ Enqueue
       ▼
┌──────────────────────┐
│   Redis Queue        │
│   (FIFO Queue)       │
└──────┬───────────────┘
       │ Dequeue
       ▼
┌──────────────────────┐
│  Background          │ (Service 2)
│  Processor           │
│  (Worker)            │
└──────┬───────────────┘
       │ Write
       ▼
┌──────────────────────┐
│  PostgreSQL          │
│  Database            │
└──────┬───────────────┘
       │ Read
       ▼
┌──────────────────────┐
│  Reporting API       │ (Service 3)
│  Port: 3002          │
│  GET /stats          │
└──────────────────────┘
```

---

## Architecture Decisions

### 1. **Asynchronous Processing with Redis Queue**

**Decision:** Use Redis as a message queue between the Ingestion API and the Background Processor.

**Why:**
- **Speed:** Redis is an in-memory data store, making enqueue operations extremely fast (sub-millisecond)
- **Reliability:** Redis provides persistence options and durability guarantees
- **Simplicity:** Simple list-based queue (RPUSH/LPOP) is easy to implement and maintain
- **Non-blocking:** The Ingestion API can immediately respond to clients without waiting for database writes
- **Decoupling:** Separates ingestion from processing, allowing each to scale independently

**Alternatives Considered:**
- **RabbitMQ/Kafka:** More features but add complexity for this use case
- **Database as Queue:** Would defeat the purpose of fast ingestion
- **In-memory Array:** Would lose data on restart

### 2. **Node.js with Express**

**Decision:** Build all services using Node.js and Express framework.

**Why:**
- **Event-driven:** Node.js excels at I/O-bound operations
- **Fast:** V8 engine provides excellent performance
- **Ecosystem:** Rich npm ecosystem with robust libraries (pg, redis, joi)
- **Simplicity:** Single language across all services

### 3. **PostgreSQL for Storage**

**Decision:** Use PostgreSQL as the primary database.

**Why:**
- **ACID Compliance:** Ensures data integrity
- **Aggregation:** Excellent support for complex queries and aggregations
- **Performance:** Great indexing capabilities for fast queries
- **Reliability:** Battle-tested, production-ready

### 4. **Pre-aggregated Statistics Tables**

**Decision:** Maintain separate `daily_stats` and `path_stats` tables updated in real-time.

**Why:**
- **Query Performance:** Reading stats is instant (no aggregation needed)
- **Scalability:** Prevents scanning millions of raw events for each report
- **Trade-off:** Slightly more complex writes for much faster reads

---

## Database Schema

### Tables

#### 1. `events` (Raw Event Storage)
```sql
CREATE TABLE events (
  id SERIAL PRIMARY KEY,
  site_id VARCHAR(255) NOT NULL,
  event_type VARCHAR(100) NOT NULL,
  path VARCHAR(500),
  user_id VARCHAR(255),
  timestamp TIMESTAMP NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Indexes
CREATE INDEX idx_events_site_timestamp ON events(site_id, timestamp);
CREATE INDEX idx_events_site_date ON events(site_id, DATE(timestamp));
CREATE INDEX idx_events_user_id ON events(user_id);
```

**Purpose:** Store all raw events for historical analysis and data integrity.

#### 2. `daily_stats` (Daily Aggregates)
```sql
CREATE TABLE daily_stats (
  id SERIAL PRIMARY KEY,
  site_id VARCHAR(255) NOT NULL,
  date DATE NOT NULL,
  total_views INTEGER DEFAULT 0,
  unique_users INTEGER DEFAULT 0,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(site_id, date)
);

-- Indexes
CREATE INDEX idx_daily_stats_site_date ON daily_stats(site_id, date);
```

**Purpose:** Pre-aggregated daily statistics for fast reporting.

#### 3. `path_stats` (Path-level Statistics)
```sql
CREATE TABLE path_stats (
  id SERIAL PRIMARY KEY,
  site_id VARCHAR(255) NOT NULL,
  date DATE NOT NULL,
  path VARCHAR(500) NOT NULL,
  views INTEGER DEFAULT 0,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(site_id, date, path)
);

-- Indexes
CREATE INDEX idx_path_stats_site_date ON path_stats(site_id, date);
```

**Purpose:** Track views per path for top paths reporting.

### Schema Diagram

```
┌─────────────────────────────────┐
│          events                 │
├─────────────────────────────────┤
│ id (PK)                         │
│ site_id                         │
│ event_type                      │
│ path                            │
│ user_id                         │
│ timestamp                       │
│ created_at                      │
└─────────────────────────────────┘
           │
           │ Aggregated by
           │ Processor
           ▼
┌─────────────────────────────────┐       ┌─────────────────────────────────┐
│       daily_stats               │       │        path_stats               │
├─────────────────────────────────┤       ├─────────────────────────────────┤
│ id (PK)                         │       │ id (PK)                         │
│ site_id                         │       │ site_id                         │
│ date                            │       │ date                            │
│ total_views                     │       │ path                            │
│ unique_users                    │       │ views                           │
│ updated_at                      │       │ updated_at                      │
└─────────────────────────────────┘       └─────────────────────────────────┘
```

---

## Prerequisites

Before running this system, ensure you have the following installed:

- **Node.js** (v16 or higher)
- **npm** (v8 or higher)
- **PostgreSQL** (v12 or higher)
- **Redis** (v6 or higher)
- **Docker & Docker Compose** (optional, for containerized deployment)

---

## Setup Instructions

### Option 1: Docker Setup (Recommended)

This is the easiest way to get started. All services run in containers.

1. **Clone or extract the repository:**
   ```bash
   cd /path/to/analytics-backend
   ```

2. **Start all services with Docker Compose:**
   ```bash
   docker-compose up --build
   ```

   This will:
   - Start PostgreSQL on port 5432
   - Start Redis on port 6379
   - Start Ingestion API on port 3001
   - Start Reporting API on port 3002
   - Start Background Processor

3. **Initialize the database:**
   
   In a new terminal:
   ```bash
   docker-compose exec ingestion npm run init:db
   ```

4. **Verify services are running:**
   ```bash
   curl http://localhost:3001/health
   curl http://localhost:3002/health
   ```

### Option 2: Local Setup

Run services directly on your machine.

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Start PostgreSQL and Redis:**
   
   Make sure PostgreSQL and Redis are running locally.

3. **Configure environment variables:**
   
   Copy `.env.example` to `.env` and update if needed:
   ```bash
   cp .env.example .env
   ```

4. **Initialize the database:**
   ```bash
   npm run init:db
   ```

5. **Start all services** (in separate terminals):

   Terminal 1 - Ingestion API:
   ```bash
   npm run ingestion
   ```

   Terminal 2 - Background Processor:
   ```bash
   npm run processor
   ```

   Terminal 3 - Reporting API:
   ```bash
   npm run reporting
   ```

### Verify Installation

Test that all services are running:

```bash
# Test Ingestion API
curl http://localhost:3001/health

# Test Reporting API
curl http://localhost:3002/health
```

Expected output for both:
```json
{"status":"ok","service":"ingestion"}
{"status":"ok","service":"reporting"}
```

---

## API Usage

### 1. Ingestion API

**Endpoint:** `POST /event`  
**Port:** 3001  
**Purpose:** Receive and queue analytics events

#### Request Format

```bash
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

#### Request Body Fields

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `site_id` | string | Yes | Unique identifier for the website |
| `event_type` | string | Yes | Type of event (e.g., "page_view") |
| `path` | string | No | URL path being viewed |
| `user_id` | string | No | Unique identifier for the user |
| `timestamp` | string | Yes | ISO 8601 formatted timestamp |

#### Success Response

```json
{
  "success": true,
  "message": "Event received"
}
```

#### Error Response

```json
{
  "success": false,
  "error": "\"site_id\" is required"
}
```

#### Additional Examples

```bash
# Event without optional fields
curl -X POST http://localhost:3001/event \
  -H "Content-Type: application/json" \
  -d '{
    "site_id": "site-abc-123",
    "event_type": "page_view",
    "timestamp": "2025-11-12T19:30:01Z"
  }'

# Multiple events (send separately)
curl -X POST http://localhost:3001/event \
  -H "Content-Type: application/json" \
  -d '{
    "site_id": "site-abc-123",
    "event_type": "page_view",
    "path": "/blog/post-1",
    "user_id": "user-abc-456",
    "timestamp": "2025-11-12T19:31:00Z"
  }'
```

---

### 2. Reporting API

**Endpoint:** `GET /stats`  
**Port:** 3002  
**Purpose:** Retrieve aggregated analytics data

#### Request Format

```bash
curl "http://localhost:3002/stats?site_id=site-abc-123&date=2025-11-12"
```

#### Query Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `site_id` | string | Yes | Website identifier |
| `date` | string | No | Date in YYYY-MM-DD format (defaults to today) |

#### Success Response

```json
{
  "site_id": "site-abc-123",
  "date": "2025-11-12",
  "total_views": 1450,
  "unique_users": 212,
  "top_paths": [
    { "path": "/pricing", "views": 700 },
    { "path": "/blog/post-1", "views": 500 },
    { "path": "/", "views": 250 }
  ]
}
```

#### Additional Examples

```bash
# Get today's stats (date optional)
curl "http://localhost:3002/stats?site_id=site-abc-123"

# Get stats for a specific date
curl "http://localhost:3002/stats?site_id=site-abc-123&date=2025-11-10"

# Get stats for date range (bonus endpoint)
curl "http://localhost:3002/stats/range?site_id=site-abc-123&start_date=2025-11-01&end_date=2025-11-12"
```

---

## Testing

### Automated Testing Script

Use the provided test scripts to verify the system:

**On Windows (PowerShell):**
```powershell
.\test-system.ps1
```

**On Linux/Mac:**
```bash
chmod +x test-system.sh
./test-system.sh
```

### Manual Testing Workflow

1. **Send some test events:**

```bash
# Event 1
curl -X POST http://localhost:3001/event \
  -H "Content-Type: application/json" \
  -d '{
    "site_id": "site-test-001",
    "event_type": "page_view",
    "path": "/home",
    "user_id": "user-001",
    "timestamp": "2025-11-12T10:00:00Z"
  }'

# Event 2
curl -X POST http://localhost:3001/event \
  -H "Content-Type: application/json" \
  -d '{
    "site_id": "site-test-001",
    "event_type": "page_view",
    "path": "/about",
    "user_id": "user-002",
    "timestamp": "2025-11-12T10:05:00Z"
  }'

# Event 3 (same user, different path)
curl -X POST http://localhost:3001/event \
  -H "Content-Type: application/json" \
  -d '{
    "site_id": "site-test-001",
    "event_type": "page_view",
    "path": "/home",
    "user_id": "user-001",
    "timestamp": "2025-11-12T10:10:00Z"
  }'
```

2. **Wait a few seconds for processing** (events are processed in near real-time)

3. **Retrieve stats:**

```bash
curl "http://localhost:3002/stats?site_id=site-test-001&date=2025-11-12"
```

Expected output:
```json
{
  "site_id": "site-test-001",
  "date": "2025-11-12",
  "total_views": 3,
  "unique_users": 2,
  "top_paths": [
    { "path": "/home", "views": 2 },
    { "path": "/about", "views": 1 }
  ]
}
```

---

## System Components

### Service 1: Ingestion API

**File:** `src/services/ingestion/server.js`

**Responsibilities:**
- Accept incoming HTTP POST requests
- Validate event data using Joi schema
- Enqueue events to Redis (non-blocking)
- Return immediate success response

**Key Features:**
- Sub-5ms response time (typically 1-2ms)
- No database writes in request path
- Validation to ensure data quality
- Graceful error handling

### Service 2: Background Processor

**File:** `src/services/processor/worker.js`

**Responsibilities:**
- Continuously poll Redis queue
- Process events in batches (up to 50 at a time)
- Write to database with transactions
- Update aggregated statistics

**Key Features:**
- Batch processing for efficiency
- Transactional writes for data integrity
- Automatic retry on failures
- Real-time aggregation updates

### Service 3: Reporting API

**File:** `src/services/reporting/server.js`

**Responsibilities:**
- Serve aggregated analytics data
- Query pre-computed statistics
- Format response data

**Key Features:**
- Fast queries (uses pre-aggregated tables)
- Flexible date filtering
- Top paths ranking
- Bonus date range endpoint

---

## Performance Considerations

### Ingestion Performance

- **Target:** Handle 10,000+ requests/second
- **Achieved through:**
  - In-memory Redis queue (sub-millisecond enqueue)
  - No database writes in request path
  - Minimal validation overhead
  - Asynchronous processing

### Processing Performance

- **Batch Processing:** 50 events per batch reduces database round-trips
- **Connection Pooling:** Reuses database connections
- **Transactional Writes:** Ensures consistency while maintaining speed
- **Pre-aggregation:** Real-time stats updates eliminate slow queries

### Query Performance

- **Indexed Queries:** All common query patterns are indexed
- **Pre-aggregated Data:** No runtime aggregation needed
- **Efficient Schema:** Separate tables for different aggregation levels

### Scalability Options

1. **Horizontal Scaling:**
   - Run multiple Ingestion API instances behind a load balancer
   - Run multiple Processor workers for parallel processing

2. **Database Scaling:**
   - Add read replicas for Reporting API
   - Partition events table by date

3. **Queue Scaling:**
   - Use Redis Cluster for higher throughput
   - Implement multiple queues for different sites

---

## Project Structure

```
analytics-backend/
├── src/
│   ├── database/
│   │   ├── pool.js              # PostgreSQL connection pool
│   │   └── init.js              # Database initialization script
│   ├── queue/
│   │   └── redis-queue.js       # Redis queue client
│   ├── validators/
│   │   └── event-validator.js   # Event validation schemas
│   └── services/
│       ├── ingestion/
│       │   └── server.js        # Ingestion API server
│       ├── processor/
│       │   ├── event-processor.js  # Event processing logic
│       │   └── worker.js        # Background worker
│       └── reporting/
│           └── server.js        # Reporting API server
├── docker-compose.yml           # Docker orchestration
├── Dockerfile                   # Container image definition
├── package.json                 # Node.js dependencies
├── .env.example                 # Environment variables template
├── test-system.sh              # Testing script (Linux/Mac)
├── test-system.ps1             # Testing script (Windows)
└── README.md                   # This file
```

---

## Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| `DB_HOST` | localhost | PostgreSQL host |
| `DB_PORT` | 5432 | PostgreSQL port |
| `DB_USER` | analytics_user | Database user |
| `DB_PASSWORD` | analytics_password | Database password |
| `DB_NAME` | analytics_db | Database name |
| `REDIS_HOST` | localhost | Redis host |
| `REDIS_PORT` | 6379 | Redis port |
| `INGESTION_PORT` | 3001 | Ingestion API port |
| `REPORTING_PORT` | 3002 | Reporting API port |
| `QUEUE_NAME` | analytics_events | Redis queue name |

---

## Troubleshooting

### Events not appearing in stats

1. Check processor is running: `docker-compose logs processor`
2. Check Redis queue length: `redis-cli LLEN analytics_events`
3. Verify database connection: `docker-compose logs postgres`

### Slow ingestion

1. Check Redis connection
2. Monitor Redis memory usage
3. Verify network latency

### Database errors

1. Check database logs: `docker-compose logs postgres`
2. Verify connection pool settings
3. Check disk space

---

## License

ISC

---

## Author

Built for high-performance analytics event capture.
