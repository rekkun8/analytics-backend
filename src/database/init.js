require('dotenv').config();
const { Client } = require('pg');

const initDatabase = async () => {
  // First connect without database to create it
  const client = new Client({
    host: process.env.DB_HOST,
    port: process.env.DB_PORT,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: 'postgres', // Connect to default database
  });

  try {
    await client.connect();
    console.log('Connected to PostgreSQL server');

    // Create database if it doesn't exist
    const dbCheckQuery = `SELECT 1 FROM pg_database WHERE datname = '${process.env.DB_NAME}'`;
    const dbExists = await client.query(dbCheckQuery);
    
    if (dbExists.rows.length === 0) {
      await client.query(`CREATE DATABASE ${process.env.DB_NAME}`);
      console.log(`Database ${process.env.DB_NAME} created successfully`);
    } else {
      console.log(`Database ${process.env.DB_NAME} already exists`);
    }

    await client.end();

    // Now connect to the analytics database to create tables
    const analyticsClient = new Client({
      host: process.env.DB_HOST,
      port: process.env.DB_PORT,
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      database: process.env.DB_NAME,
    });

    await analyticsClient.connect();
    console.log(`Connected to ${process.env.DB_NAME} database`);

    // Create events table
    const createEventsTable = `
      CREATE TABLE IF NOT EXISTS events (
        id SERIAL PRIMARY KEY,
        site_id VARCHAR(255) NOT NULL,
        event_type VARCHAR(100) NOT NULL,
        path VARCHAR(500),
        user_id VARCHAR(255),
        timestamp TIMESTAMP NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_site_timestamp (site_id, timestamp),
        INDEX idx_site_date (site_id, DATE(timestamp)),
        INDEX idx_user_id (user_id)
      );
    `;

    // Create daily aggregates table for faster reporting
    const createDailyStatsTable = `
      CREATE TABLE IF NOT EXISTS daily_stats (
        id SERIAL PRIMARY KEY,
        site_id VARCHAR(255) NOT NULL,
        date DATE NOT NULL,
        total_views INTEGER DEFAULT 0,
        unique_users INTEGER DEFAULT 0,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(site_id, date)
      );
    `;

    // Create path stats table
    const createPathStatsTable = `
      CREATE TABLE IF NOT EXISTS path_stats (
        id SERIAL PRIMARY KEY,
        site_id VARCHAR(255) NOT NULL,
        date DATE NOT NULL,
        path VARCHAR(500) NOT NULL,
        views INTEGER DEFAULT 0,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(site_id, date, path)
      );
    `;

    await analyticsClient.query(createEventsTable);
    console.log('Events table created successfully');

    await analyticsClient.query(createDailyStatsTable);
    console.log('Daily stats table created successfully');

    await analyticsClient.query(createPathStatsTable);
    console.log('Path stats table created successfully');

    // Create indexes
    await analyticsClient.query(`
      CREATE INDEX IF NOT EXISTS idx_events_site_timestamp ON events(site_id, timestamp);
    `);
    await analyticsClient.query(`
      CREATE INDEX IF NOT EXISTS idx_events_site_date ON events(site_id, DATE(timestamp));
    `);
    await analyticsClient.query(`
      CREATE INDEX IF NOT EXISTS idx_events_user_id ON events(user_id);
    `);
    await analyticsClient.query(`
      CREATE INDEX IF NOT EXISTS idx_daily_stats_site_date ON daily_stats(site_id, date);
    `);
    await analyticsClient.query(`
      CREATE INDEX IF NOT EXISTS idx_path_stats_site_date ON path_stats(site_id, date);
    `);

    console.log('Indexes created successfully');

    await analyticsClient.end();
    console.log('Database initialization completed successfully!');
  } catch (error) {
    console.error('Error initializing database:', error);
    throw error;
  }
};

// Run if called directly
if (require.main === module) {
  initDatabase()
    .then(() => process.exit(0))
    .catch((error) => {
      console.error(error);
      process.exit(1);
    });
}

module.exports = initDatabase;
