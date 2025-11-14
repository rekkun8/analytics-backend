# Architecture Decision Record

## Context

We need to build a high-performance analytics event capture system that can:
1. Ingest events extremely fast (target: <5ms response time)
2. Process events reliably in the background
3. Provide fast reporting on aggregated data

## Key Decisions

### Decision 1: Redis Queue for Asynchronous Processing

**Status:** Accepted

**Context:**
The primary requirement is that the ingestion endpoint must be extremely fast and should not make the client wait for database writes.

**Decision:**
Use Redis as an in-memory message queue between the Ingestion API and the Background Processor.

**Rationale:**
- **Performance:** Redis RPUSH operation takes <1ms, allowing immediate response to clients
- **Reliability:** Redis provides AOF and RDB persistence options
- **Simplicity:** List-based queue is simple to implement and debug
- **Decoupling:** Complete separation of ingestion and processing concerns
- **Scalability:** Can easily scale by adding more processor workers

**Alternatives Considered:**

1. **Direct Database Writes**
   - ❌ Too slow (10-50ms per write)
   - ❌ Makes client wait
   - ❌ Database bottleneck

2. **RabbitMQ**
   - ✅ More features (acknowledgments, dead letter queues)
   - ❌ More complex setup
   - ❌ Heavier resource usage
   - ❌ Overkill for this use case

3. **Apache Kafka**
   - ✅ Excellent for large-scale streaming
   - ❌ Complex setup and operations
   - ❌ Over-engineered for this scope

4. **In-Memory Array/Buffer**
   - ✅ Extremely fast
   - ❌ Data loss on restart
   - ❌ No persistence

**Consequences:**
- ✅ Sub-millisecond ingestion response times
- ✅ System resilience (queue survives service restarts)
- ⚠️ Need to monitor queue depth
- ⚠️ Redis becomes a critical dependency

---

### Decision 2: Pre-Aggregated Statistics Tables

**Status:** Accepted

**Context:**
Reporting queries need to be fast, but aggregating millions of raw events on every query would be too slow.

**Decision:**
Maintain separate `daily_stats` and `path_stats` tables that are updated in real-time by the processor.

**Rationale:**
- **Query Performance:** Stats queries become simple lookups (1-5ms)
- **Scalability:** No need to scan millions of rows for each report
- **Trade-off:** Accept slightly more complex writes for much faster reads
- **Real-time:** Stats are updated as events are processed (within seconds)

**Alternatives Considered:**

1. **Query Raw Events Every Time**
   - ✅ Simplest schema
   - ❌ Slow queries as data grows
   - ❌ Not scalable

2. **Periodic Batch Aggregation**
   - ✅ Reduces write complexity
   - ❌ Stale data (hours old)
   - ❌ Doesn't meet real-time requirement

3. **Materialized Views**
   - ✅ Database-native solution
   - ❌ Refresh overhead
   - ❌ Less flexible

**Consequences:**
- ✅ Fast reporting queries
- ✅ Real-time or near-real-time stats
- ⚠️ More complex processor logic
- ⚠️ Slightly higher database write load

---

### Decision 3: Node.js with Express

**Status:** Accepted

**Context:**
Need to choose a technology stack for implementing the three services.

**Decision:**
Use Node.js with Express framework for all services.

**Rationale:**
- **Event-Driven:** Node.js excels at I/O-bound operations
- **Performance:** V8 engine provides excellent performance for this use case
- **Ecosystem:** Mature libraries (pg, redis, joi) available
- **Single Language:** All services use JavaScript
- **Fast Development:** Quick to build and iterate

**Alternatives Considered:**

1. **Go**
   - ✅ Excellent performance
   - ✅ Great for concurrent processing
   - ❌ Longer development time
   - ❌ More verbose

2. **Python with FastAPI**
   - ✅ Clean syntax
   - ❌ Slower than Node.js for I/O
   - ❌ GIL limitations

3. **Java with Spring Boot**
   - ✅ Enterprise-grade
   - ❌ Heavy memory footprint
   - ❌ Slower startup
   - ❌ More complex

**Consequences:**
- ✅ Rapid development
- ✅ Good performance for I/O operations
- ⚠️ Single-threaded (but event-driven model works well here)

---

### Decision 4: Batch Processing in Worker

**Status:** Accepted

**Context:**
The background processor needs to efficiently process events from the queue.

**Decision:**
Process events in batches of up to 50, using database transactions.

**Rationale:**
- **Efficiency:** Reduces database connection overhead
- **Throughput:** Can process more events per second
- **Atomicity:** Transaction ensures all-or-nothing for batch

**Consequences:**
- ✅ Higher throughput
- ✅ Better resource utilization
- ⚠️ Slight processing delay (batch accumulation)
- ⚠️ Need to handle partial batch failures

---

### Decision 5: PostgreSQL Over NoSQL

**Status:** Accepted

**Context:**
Need to choose a database for storing events and aggregated statistics.

**Decision:**
Use PostgreSQL as the primary database.

**Rationale:**
- **ACID Compliance:** Critical for accurate analytics
- **Aggregation:** Excellent SQL aggregation support
- **Indexes:** Rich indexing for fast queries
- **Reliability:** Battle-tested
- **Transactions:** Essential for maintaining data consistency

**Alternatives Considered:**

1. **MongoDB**
   - ✅ Flexible schema
   - ❌ Weaker consistency guarantees
   - ❌ Less efficient for aggregations

2. **ClickHouse**
   - ✅ Optimized for analytics
   - ✅ Excellent query performance
   - ❌ More complex to operate
   - ❌ Overkill for this scale

3. **Cassandra**
   - ✅ Excellent write performance
   - ❌ Complex aggregations
   - ❌ Eventual consistency challenges

**Consequences:**
- ✅ Strong consistency
- ✅ Powerful query capabilities
- ✅ Well-understood operations
- ⚠️ Need to manage indexes carefully

---

## Summary

The architecture prioritizes:
1. **Speed** - Redis queue enables sub-millisecond ingestion
2. **Reliability** - PostgreSQL ensures data integrity
3. **Scalability** - Decoupled services can scale independently
4. **Simplicity** - Proven technologies with straightforward operations

This design successfully meets the core requirement of fast ingestion while maintaining data reliability and query performance.
