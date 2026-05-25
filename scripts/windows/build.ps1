# build.ps1 - Script de compilación completo
Write-Host "🔨 Compilando Doc Generator Multi-IA..." -ForegroundColor Cyan

# 1. Compilar TypeScript
Write-Host "📦 Compilando TypeScript..." -ForegroundColor Yellow
npx tsc

if ($LASTEXITCODE -ne 0) {
    Write-Host "❌ Error en compilación" -ForegroundColor Red
    exit 1
}

# 2. Copiar plantillas
Write-Host "📄 Copiando plantillas..." -ForegroundColor Yellow

# Crear directorios
$techDir = "dist/templates/tech"
$userDir = "dist/templates/user"

if (-not (Test-Path $techDir)) { New-Item -ItemType Directory -Path $techDir -Force }
if (-not (Test-Path $userDir)) { New-Item -ItemType Directory -Path $userDir -Force }

# Copiar archivos
Copy-Item "src/templates/tech/index.html" "$techDir/index.html" -Force
Copy-Item "src/templates/user/index.html" "$userDir/index.html" -Force

Write-Host "✅ Plantillas copiadas" -ForegroundColor Green

# 3. Verificar
Write-Host "`n📁 Archivos generados:" -ForegroundColor Cyan
Get-ChildItem -Path "dist" -Recurse -File | Where-Object { $_.Extension -in '.js', '.html' } | ForEach-Object {
    Write-Host "   - $($_.FullName)" -ForegroundColor Gray
}

Write-Host "`n✅ Build completado exitosamente!" -ForegroundColor Green