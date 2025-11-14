require('dotenv').config();
const queueClient = require('../../queue/redis-queue');
const pool = require('../../database/pool');

class EventProcessor {
  constructor() {
    this.isRunning = false;
    this.pollInterval = 100; // Poll every 100ms
    this.batchSize = 50; // Process up to 50 events per batch
  }

  async processEvent(event) {
    const client = await pool.connect();
    
    try {
      await client.query('BEGIN');

      // Insert raw event
      await client.query(
        `INSERT INTO events (site_id, event_type, path, user_id, timestamp)
         VALUES ($1, $2, $3, $4, $5)`,
        [event.site_id, event.event_type, event.path || '', event.user_id || '', event.timestamp]
      );

      // Update aggregated statistics
      const eventDate = new Date(event.timestamp).toISOString().split('T')[0];

      // Update daily stats
      await client.query(
        `INSERT INTO daily_stats (site_id, date, total_views, unique_users)
         VALUES ($1, $2, 1, 0)
         ON CONFLICT (site_id, date)
         DO UPDATE SET 
           total_views = daily_stats.total_views + 1,
           updated_at = CURRENT_TIMESTAMP`,
        [event.site_id, eventDate]
      );

      // Update path stats if path is provided
      if (event.path) {
        await client.query(
          `INSERT INTO path_stats (site_id, date, path, views)
           VALUES ($1, $2, $3, 1)
           ON CONFLICT (site_id, date, path)
           DO UPDATE SET 
             views = path_stats.views + 1,
             updated_at = CURRENT_TIMESTAMP`,
          [event.site_id, eventDate, event.path]
        );
      }

      // Update unique users count (this is approximate for performance)
      if (event.user_id) {
        const uniqueCheck = await client.query(
          `SELECT COUNT(DISTINCT user_id) as unique_count
           FROM events
           WHERE site_id = $1 AND DATE(timestamp) = $2`,
          [event.site_id, eventDate]
        );

        if (uniqueCheck.rows.length > 0) {
          await client.query(
            `UPDATE daily_stats 
             SET unique_users = $1, updated_at = CURRENT_TIMESTAMP
             WHERE site_id = $2 AND date = $3`,
            [uniqueCheck.rows[0].unique_count, event.site_id, eventDate]
          );
        }
      }

      await client.query('COMMIT');
    } catch (error) {
      await client.query('ROLLBACK');
      console.error('Error processing event:', error);
      throw error;
    } finally {
      client.release();
    }
  }

  async processBatch() {
    const events = [];
    
    // Dequeue up to batchSize events
    for (let i = 0; i < this.batchSize; i++) {
      const event = await queueClient.dequeue();
      if (!event) break;
      events.push(event);
    }

    if (events.length === 0) {
      return 0;
    }

    // Process all events
    const results = await Promise.allSettled(
      events.map(event => this.processEvent(event))
    );

    const successful = results.filter(r => r.status === 'fulfilled').length;
    const failed = results.filter(r => r.status === 'rejected').length;

    if (failed > 0) {
      console.error(`Batch processing: ${successful} successful, ${failed} failed`);
    } else {
      console.log(`Processed ${successful} events`);
    }

    return events.length;
  }

  async start() {
    console.log('Starting event processor...');
    this.isRunning = true;

    while (this.isRunning) {
      try {
        const queueLength = await queueClient.getQueueLength();
        
        if (queueLength > 0) {
          console.log(`Queue length: ${queueLength}`);
          await this.processBatch();
        } else {
          // Wait a bit if queue is empty
          await new Promise(resolve => setTimeout(resolve, this.pollInterval));
        }
      } catch (error) {
        console.error('Error in processor loop:', error);
        // Wait before retrying
        await new Promise(resolve => setTimeout(resolve, 1000));
      }
    }
  }

  stop() {
    console.log('Stopping event processor...');
    this.isRunning = false;
  }
}

module.exports = EventProcessor;
