require('dotenv').config();
const express = require('express');
const queueClient = require('../../queue/redis-queue');
const { validateEvent } = require('../../validators/event-validator');

const app = express();
const PORT = process.env.INGESTION_PORT || 3001;

// Middleware
app.use(express.json());

// Health check endpoint
app.get('/health', (req, res) => {
  res.status(200).json({ status: 'ok', service: 'ingestion' });
});

// Event ingestion endpoint - optimized for speed
app.post('/event', async (req, res) => {
  try {
    // Fast validation
    const validation = validateEvent(req.body);
    
    if (!validation.valid) {
      return res.status(400).json({
        success: false,
        error: validation.error,
      });
    }

    // Enqueue the event (non-blocking, fast operation)
    // Fire and forget - we don't wait for processing
    queueClient.enqueue(validation.value).catch((err) => {
      console.error('Error enqueueing event:', err);
    });

    // Immediately respond to client
    res.status(200).json({
      success: true,
      message: 'Event received',
    });
  } catch (error) {
    console.error('Error in /event endpoint:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error',
    });
  }
});

// Initialize queue connection and start server
const startServer = async () => {
  try {
    await queueClient.connect();
    console.log('Queue client connected');

    app.listen(PORT, () => {
      console.log(`Ingestion API listening on port ${PORT}`);
      console.log(`POST http://localhost:${PORT}/event to send events`);
    });
  } catch (error) {
    console.error('Failed to start ingestion server:', error);
    process.exit(1);
  }
};

// Graceful shutdown
process.on('SIGTERM', async () => {
  console.log('SIGTERM received, shutting down gracefully...');
  await queueClient.close();
  process.exit(0);
});

process.on('SIGINT', async () => {
  console.log('SIGINT received, shutting down gracefully...');
  await queueClient.close();
  process.exit(0);
});

startServer();
