$root = $PSScriptRoot

# 1. Kiem tra MySQL (XAMPP)
$mysql = Test-NetConnection localhost -Port 3306 -InformationLevel Quiet -WarningAction SilentlyContinue
if (-not $mysql) {
    Write-Host "MySQL chua chay. Hay bat MySQL trong XAMPP roi chay lai." -ForegroundColor Red
    pause
    exit
}

# 2. Ollama: chi chay neu chua chay
try {
    Invoke-RestMethod http://localhost:11434/api/version -TimeoutSec 2 | Out-Null
    Write-Host "Ollama dang chay san." -ForegroundColor Green
} catch {
    Start-Process powershell -ArgumentList '-NoExit','-Command','ollama serve'
}

# 3. Backend
if (-not (Test-Path "$root\backend\run-local.ps1")) {
    Write-Host "Thieu backend\run-local.ps1 (copy tu run-local.example.ps1 va dien secret)." -ForegroundColor Red
    pause
    exit
}
Start-Process powershell -WorkingDirectory "$root\backend" -ArgumentList '-NoExit','-File','.\run-local.ps1'

# 4. Frontend
Start-Process powershell -WorkingDirectory "$root\frontend" -ArgumentList '-NoExit','-Command','npm run dev'

# 5. ngrok (chi can khi demo thanh toan SePay)
$ng = Read-Host "Bat ngrok cho SePay? (y/n)"
if ($ng -eq 'y') {
    Start-Process powershell -ArgumentList '-NoExit','-Command','ngrok http 8080'
}

# 6. Cho backend len roi mo trinh duyet
Write-Host "Dang cho backend khoi dong (toi da 120 giay)..."
$ok = $false
for ($i = 0; $i -lt 40; $i++) {
    Start-Sleep -Seconds 3
    if (Test-NetConnection localhost -Port 8080 -InformationLevel Quiet -WarningAction SilentlyContinue) { $ok = $true; break }
}
if ($ok) { Start-Process "http://localhost:5173" }
else { Write-Host "Backend chua len. Xem cua so backend de biet loi." -ForegroundColor Yellow }