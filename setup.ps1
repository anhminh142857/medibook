# setup.ps1 - Cai dat moi truong lan dau cho MediBook
# Chay: .\setup.ps1
# Yeu cau: JDK 17, Node.js, MySQL, file database/data.sql

$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $root

Write-Host "=== MediBook Setup ===" -ForegroundColor Cyan

function Test-Tool {
    param($name, $cmd)
    if (-not (Get-Command $cmd -ErrorAction SilentlyContinue)) {
        Write-Host "LOI: Khong tim thay '$name'. Hay cai dat va them vao PATH." -ForegroundColor Red
        exit 1
    }
    Write-Host "OK: $name da co." -ForegroundColor Green
}

# 1. Kiem tra cong cu
Write-Host "`n[1/6] Kiem tra cong cu..." -ForegroundColor Yellow
Test-Tool "Java" "java"
Test-Tool "Node.js" "node"
Test-Tool "npm" "npm"
Test-Tool "MySQL" "mysql"

# 2. Cai dependencies frontend
Write-Host "`n[2/6] Cai dependencies frontend..." -ForegroundColor Yellow
Push-Location "$root\frontend"
npm ci
if ($LASTEXITCODE -ne 0) { Write-Host "LOI: npm ci that bai." -ForegroundColor Red; Pop-Location; exit 1 }
Pop-Location
Write-Host "OK: npm ci thanh cong." -ForegroundColor Green

# 3. Tao database
$dbName = "medibook_demo"
Write-Host "`n[3/6] Tao database '$dbName' (neu chua co)..." -ForegroundColor Yellow
mysql -u root -p -e "CREATE DATABASE IF NOT EXISTS $dbName CHARACTER SET utf8mb4;"
if ($LASTEXITCODE -ne 0) { Write-Host "LOI: Khong tao duoc database. Kiem tra user/pass MySQL." -ForegroundColor Red; exit 1 }
Write-Host "OK: Database '$dbName' san sang." -ForegroundColor Green

# 4. Import du lieu mau (qua cmd vi PowerShell khong ho tro toan tu <)
Write-Host "`n[4/6] Import du lieu mau tu database/data.sql..." -ForegroundColor Yellow
cmd /c "mysql --default-character-set=utf8mb4 -u root -p $dbName < `"$root\database\data.sql`""
if ($LASTEXITCODE -ne 0) { Write-Host "LOI: Import SQL that bai." -ForegroundColor Red; exit 1 }
Write-Host "OK: Import SQL thanh cong." -ForegroundColor Green

# 5. Build backend
Write-Host "`n[5/6] Build backend..." -ForegroundColor Yellow
Push-Location "$root\backend"
.\mvnw.cmd -q -DskipTests package
if ($LASTEXITCODE -ne 0) { Write-Host "LOI: Build backend that bai." -ForegroundColor Red; Pop-Location; exit 1 }
Pop-Location
Write-Host "OK: Backend build thanh cong." -ForegroundColor Green

# 6. Build frontend
Write-Host "`n[6/6] Build frontend..." -ForegroundColor Yellow
Push-Location "$root\frontend"
npm run build
if ($LASTEXITCODE -ne 0) { Write-Host "LOI: Build frontend that bai." -ForegroundColor Red; Pop-Location; exit 1 }
Pop-Location
Write-Host "OK: Frontend build thanh cong." -ForegroundColor Green

Write-Host "`n=== HOAN TAT ===" -ForegroundColor Cyan
Write-Host "Moi truong da san sang. Chay: .\start-demo.bat" -ForegroundColor Green