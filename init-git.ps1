# PowerShell script to initialize Git repository

Write-Host "Initializing Git repository..." -ForegroundColor Cyan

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

Write-Host ""
Write-Host "Git repository initialized!" -ForegroundColor Green
Write-Host ""
Write-Host "To push to GitHub:" -ForegroundColor Yellow
Write-Host "  1. Create a new repository on GitHub"
Write-Host "  2. Run: git remote add origin <your-repo-url>"
Write-Host "  3. Run: git branch -M main"
Write-Host "  4. Run: git push -u origin main"
