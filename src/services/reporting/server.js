require('dotenv').config();
const express = require('express');
const pool = require('../../database/pool');

const app = express();
const PORT = process.env.REPORTING_PORT || 3002;

// Middleware
app.use(express.json());

// Health check endpoint
app.get('/health', (req, res) => {
  res.status(200).json({ status: 'ok', service: 'reporting' });
});

// Stats endpoint
app.get('/stats', async (req, res) => {
  try {
    const { site_id, date } = req.query;

    // Validate required parameter
    if (!site_id) {
      return res.status(400).json({
        success: false,
        error: 'site_id parameter is required',
      });
    }

    // Use provided date or default to today
    const targetDate = date || new Date().toISOString().split('T')[0];

    // Validate date format
    if (!/^\d{4}-\d{2}-\d{2}$/.test(targetDate)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid date format. Use YYYY-MM-DD',
      });
    }

    // Query daily stats
    const dailyStatsQuery = await pool.query(
      `SELECT total_views, unique_users
       FROM daily_stats
       WHERE site_id = $1 AND date = $2`,
      [site_id, targetDate]
    );

    // Query top paths
    const topPathsQuery = await pool.query(
      `SELECT path, views
       FROM path_stats
       WHERE site_id = $1 AND date = $2
       ORDER BY views DESC
       LIMIT 10`,
      [site_id, targetDate]
    );

    // Prepare response
    const response = {
      site_id,
      date: targetDate,
      total_views: 0,
      unique_users: 0,
      top_paths: [],
    };

    if (dailyStatsQuery.rows.length > 0) {
      response.total_views = dailyStatsQuery.rows[0].total_views;
      response.unique_users = dailyStatsQuery.rows[0].unique_users;
    }

    response.top_paths = topPathsQuery.rows.map(row => ({
      path: row.path,
      views: row.views,
    }));

    res.status(200).json(response);
  } catch (error) {
    console.error('Error in /stats endpoint:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error',
    });
  }
});

// Additional endpoint to get stats for a date range
app.get('/stats/range', async (req, res) => {
  try {
    const { site_id, start_date, end_date } = req.query;

    if (!site_id || !start_date || !end_date) {
      return res.status(400).json({
        success: false,
        error: 'site_id, start_date, and end_date parameters are required',
      });
    }

    // Query stats for date range
    const rangeStatsQuery = await pool.query(
      `SELECT 
         date,
         total_views,
         unique_users
       FROM daily_stats
       WHERE site_id = $1 AND date BETWEEN $2 AND $3
       ORDER BY date ASC`,
      [site_id, start_date, end_date]
    );

    const response = {
      site_id,
      start_date,
      end_date,
      daily_stats: rangeStatsQuery.rows.map(row => ({
        date: row.date.toISOString().split('T')[0],
        total_views: row.total_views,
        unique_users: row.unique_users,
      })),
      total_views: rangeStatsQuery.rows.reduce((sum, row) => sum + row.total_views, 0),
      total_unique_users: Math.max(...rangeStatsQuery.rows.map(row => row.unique_users), 0),
    };

    res.status(200).json(response);
  } catch (error) {
    console.error('Error in /stats/range endpoint:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error',
    });
  }
});

// Start server
app.listen(PORT, () => {
  console.log(`Reporting API listening on port ${PORT}`);
  console.log(`GET http://localhost:${PORT}/stats?site_id=<id>&date=<YYYY-MM-DD>`);
});

// Graceful shutdown
process.on('SIGTERM', async () => {
  console.log('SIGTERM received, shutting down gracefully...');
  await pool.end();
  process.exit(0);
});

process.on('SIGINT', async () => {
  console.log('SIGINT received, shutting down gracefully...');
  await pool.end();
  process.exit(0);
});
