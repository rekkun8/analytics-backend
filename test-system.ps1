# PowerShell script to test the analytics system

$BASE_URL_INGESTION = "http://localhost:3001"
$BASE_URL_REPORTING = "http://localhost:3002"

Write-Host "Testing Analytics System..." -ForegroundColor Cyan
Write-Host "==========================" -ForegroundColor Cyan
Write-Host ""

# Test 1: Health check - Ingestion
Write-Host "1. Testing Ingestion API health..." -ForegroundColor Yellow
Invoke-RestMethod -Uri "$BASE_URL_INGESTION/health" -Method Get | ConvertTo-Json
Write-Host ""

# Test 2: Health check - Reporting
Write-Host "2. Testing Reporting API health..." -ForegroundColor Yellow
Invoke-RestMethod -Uri "$BASE_URL_REPORTING/health" -Method Get | ConvertTo-Json
Write-Host ""

# Test 3: Send test events
Write-Host "3. Sending test events..." -ForegroundColor Yellow

$SITE_ID = "site-abc-123"
$CURRENT_DATE = (Get-Date).ToUniversalTime().ToString("yyyy-MM-ddTHH:mm:ssZ")

# Event 1
$event1 = @{
    site_id = $SITE_ID
    event_type = "page_view"
    path = "/pricing"
    user_id = "user-xyz-789"
    timestamp = $CURRENT_DATE
} | ConvertTo-Json

Invoke-RestMethod -Uri "$BASE_URL_INGESTION/event" -Method Post -Body $event1 -ContentType "application/json" | ConvertTo-Json

# Event 2
$event2 = @{
    site_id = $SITE_ID
    event_type = "page_view"
    path = "/blog/post-1"
    user_id = "user-abc-456"
    timestamp = $CURRENT_DATE
} | ConvertTo-Json

Invoke-RestMethod -Uri "$BASE_URL_INGESTION/event" -Method Post -Body $event2 -ContentType "application/json" | ConvertTo-Json

# Event 3
$event3 = @{
    site_id = $SITE_ID
    event_type = "page_view"
    path = "/"
    user_id = "user-def-123"
    timestamp = $CURRENT_DATE
} | ConvertTo-Json

Invoke-RestMethod -Uri "$BASE_URL_INGESTION/event" -Method Post -Body $event3 -ContentType "application/json" | ConvertTo-Json

Write-Host ""
Write-Host "Waiting 5 seconds for events to be processed..." -ForegroundColor Yellow
Start-Sleep -Seconds 5

# Test 4: Get stats
Write-Host ""
Write-Host "4. Retrieving stats..." -ForegroundColor Yellow
$TODAY = (Get-Date).ToString("yyyy-MM-dd")
Invoke-RestMethod -Uri "$BASE_URL_REPORTING/stats?site_id=$SITE_ID&date=$TODAY" -Method Get | ConvertTo-Json -Depth 10

Write-Host ""
Write-Host "==========================" -ForegroundColor Cyan
Write-Host "Testing complete!" -ForegroundColor Green
