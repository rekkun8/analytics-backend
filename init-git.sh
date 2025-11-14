#!/bin/bash

# Initialize a Git repository for the project

echo "Initializing Git repository..."

# Initialize git
git init

# Add all files
git add .

# Create initial commit
git commit -m "Initial commit: Analytics Backend Service

- Ingestion API for fast event capture
- Background processor with Redis queue
- Reporting API for aggregated statistics
- PostgreSQL database with optimized schema
- Docker Compose for easy deployment
- Comprehensive documentation"

echo ""
echo "Git repository initialized!"
echo ""
echo "To push to GitHub:"
echo "  1. Create a new repository on GitHub"
echo "  2. Run: git remote add origin <your-repo-url>"
echo "  3. Run: git branch -M main"
echo "  4. Run: git push -u origin main"
