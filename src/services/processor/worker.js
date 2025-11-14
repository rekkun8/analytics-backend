require('dotenv').config();
const queueClient = require('../../queue/redis-queue');
const EventProcessor = require('./event-processor');

const startWorker = async () => {
  try {
    console.log('Initializing event processor worker...');
    
    // Connect to queue
    await queueClient.connect();
    console.log('Connected to Redis queue');

    // Create and start processor
    const processor = new EventProcessor();

    // Graceful shutdown
    const shutdown = async () => {
      console.log('Shutting down worker...');
      processor.stop();
      await queueClient.close();
      await new Promise(resolve => setTimeout(resolve, 1000)); // Give time for current batch
      process.exit(0);
    };

    process.on('SIGTERM', shutdown);
    process.on('SIGINT', shutdown);

    // Start processing
    await processor.start();
  } catch (error) {
    console.error('Failed to start worker:', error);
    process.exit(1);
  }
};

startWorker();
