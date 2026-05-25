#!/usr/bin/env pwsh
# quick-start.ps1 - Inicio rápido interactivo para Windows

Write-Host @"
╔══════════════════════════════════════════════════════════════╗
║     🚀 Doc Generator Multi-IA - Inicio Rápido (Windows)      ║
║     Generador de documentación con soporte multi-IA          ║
╚══════════════════════════════════════════════════════════════╝
"@ -ForegroundColor Cyan

# Verificar Node.js
if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
    Write-Host "❌ Node.js no está instalado" -ForegroundColor Red
    Write-Host "📥 Descarga desde: https://nodejs.org/" -ForegroundColor Yellow
    pause
    exit 1
}

# Verificar si está compilado
if (-not (Test-Path "dist/cli.js")) {
    Write-Host "📦 Proyecto no compilado. Compilando..." -ForegroundColor Yellow
    & "$PSScriptRoot\build.ps1"
    if ($LASTEXITCODE -ne 0) {
        Write-Host "❌ Error en compilación" -ForegroundColor Red
        pause
        exit 1
    }
}

# Verificar/crear .env
if (-not (Test-Path ".env")) {
    Write-Host "⚠️  No se encontró archivo .env" -ForegroundColor Yellow
    $createEnv = Read-Host "¿Crear archivo .env de ejemplo? (s/n) [s]"
    if ($createEnv -ne "n") {
        Copy-Item ".env.example" ".env"
        Write-Host "✅ Archivo .env creado. Edítalo para agregar tus API keys" -ForegroundColor Green
        Start-Process notepad.exe ".env"
        Read-Host "Presiona Enter cuando hayas terminado de editar"
    }
}

# Configuración
Write-Host "`n⚙️  Configuración:" -ForegroundColor Cyan
$projectPath = Read-Host "📁 Ruta del proyecto a documentar"

if (-not (Test-Path $projectPath)) {
    Write-Host "❌ La ruta no existe" -ForegroundColor Red
    pause
    exit 1
}

$outputDir = Read-Host "📂 Directorio de salida [./output]"
if ([string]::IsNullOrWhiteSpace($outputDir)) { $outputDir = "./output" }

Write-Host "`n🤖 Opciones de IA:" -ForegroundColor Cyan
$useAI = Read-Host "¿Usar análisis con IA? (s/n) [s]"
$aiFlag = if ($useAI -eq "n") { "--no-ai" } else { "" }

$useCache = Read-Host "¿Usar caché? (s/n) [s]"
$cacheFlag = if ($useCache -eq "n") { "--no-cache" } else { "" }

$strategy = Read-Host "Estrategia de IA (sequential/roundRobin/fastest) [sequential]"
if ([string]::IsNullOrWhiteSpace($strategy)) { $strategy = "sequential" }

# Mostrar resumen
Write-Host "`n📋 Resumen:" -ForegroundColor Cyan
Write-Host "   Proyecto: $projectPath" -ForegroundColor Gray
Write-Host "   Salida: $outputDir" -ForegroundColor Gray
Write-Host "   Estrategia: $strategy" -ForegroundColor Gray
Write-Host "   IA: $(if ($useAI -eq 'n') { 'Desactivada' } else { 'Activada' })" -ForegroundColor Gray
Write-Host "   Caché: $(if ($useCache -eq 'n') { 'Desactivado' } else { 'Activado' })" -ForegroundColor Gray

$confirm = Read-Host "`n¿Continuar? (s/n) [s]"
if ($confirm -eq "n") { 
    Write-Host "Cancelado" -ForegroundColor Yellow
    pause
    exit 0 
}

# Ejecutar
Write-Host "`n🚀 Generando documentación..." -ForegroundColor Green
node dist/cli.js generate --input "$projectPath" --output "$outputDir" --ai-strategy "$strategy" $aiFlag $cacheFlag

if ($LASTEXITCODE -eq 0) {
    Write-Host "`n✅ ¡Documentación generada exitosamente!" -ForegroundColor Green
    Write-Host "📄 Abrir documentación:" -ForegroundColor Cyan
    Write-Host "   Documentación técnica: $outputDir\tech-doc\index.html" -ForegroundColor Gray
    Write-Host "   Manual de usuario: $outputDir\user-manual\index.html" -ForegroundColor Gray
    
    $open = Read-Host "`n¿Abrir documentación en el navegador? (s/n) [s]"
    if ($open -ne "n") {
        if (Test-Path "$outputDir\tech-doc\index.html") {
            Start-Process "$outputDir\tech-doc\index.html"
        }
    }
} else {
    Write-Host "❌ Error al generar documentación" -ForegroundColor Red
}

Write-Host "`nPresiona cualquier tecla para salir..."
pause > $null