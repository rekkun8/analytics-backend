require('dotenv').config();
const redis = require('redis');

class QueueClient {
  constructor() {
    this.client = null;
    this.queueName = process.env.QUEUE_NAME || 'analytics_events';
  }

  async connect() {
    if (this.client) {
      return this.client;
    }

    this.client = redis.createClient({
      socket: {
        host: process.env.REDIS_HOST || 'localhost',
        port: process.env.REDIS_PORT || 6379,
      },
    });

    this.client.on('error', (err) => {
      console.error('Redis Client Error:', err);
    });

    this.client.on('connect', () => {
      console.log('Connected to Redis');
    });

    await this.client.connect();
    return this.client;
  }

  async enqueue(event) {
    if (!this.client) {
      await this.connect();
    }
    
    const eventString = JSON.stringify(event);
    await this.client.rPush(this.queueName, eventString);
  }

  async dequeue() {
    if (!this.client) {
      await this.connect();
    }
    
    const eventString = await this.client.lPop(this.queueName);
    if (eventString) {
      return JSON.parse(eventString);
    }
    return null;
  }

  async getQueueLength() {
    if (!this.client) {
      await this.connect();
    }
    
    return await this.client.lLen(this.queueName);
  }

  async close() {
    if (this.client) {
      await this.client.quit();
      this.client = null;
    }
  }
}

module.exports = new QueueClient();
