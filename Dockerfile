FROM node:18-alpine

WORKDIR /app

# Copy package files
COPY package*.json ./

# Install dependencies
RUN npm install --production

# Copy application code
COPY . .

# Expose ports (will be overridden by docker-compose)
EXPOSE 3001 3002

# Default command (will be overridden by docker-compose)
CMD ["npm", "run", "ingestion"]
