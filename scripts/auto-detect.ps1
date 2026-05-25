#!/usr/bin/env pwsh
# auto-detect.ps1 - Detecta el sistema operativo y ejecuta el script correspondiente

$os = $env:OS
$isWindows = $os -like "*Windows*"
$isLinux = $false
$isMac = $false

# Detectar WSL
if (Test-Path "/proc/version") {
    $wslVersion = Get-Content "/proc/version" 2>$null
    if ($wslVersion -like "*Microsoft*") {
        $isLinux = $true
        Write-Host "🪟 Detectado WSL (Windows Subsystem for Linux)" -ForegroundColor Cyan
    }
}

# Detectar Linux/Mac por otros medios
if (-not $isWindows -and -not $isLinux) {
    $uname = uname -s 2>$null
    if ($uname -eq "Linux") { $isLinux = $true }
    if ($uname -eq "Darwin") { $isMac = $true }
}

Write-Host "🔍 Sistema detectado:" -ForegroundColor Cyan
if ($isWindows) {
    Write-Host "   Windows" -ForegroundColor Green
    Write-Host "🚀 Ejecutando script para Windows..." -ForegroundColor Yellow
    & "$PSScriptRoot\windows\quick-start.ps1"
} elseif ($isLinux) {
    Write-Host "   Linux" -ForegroundColor Green
    Write-Host "🚀 Ejecutando script para Linux..." -ForegroundColor Yellow
    bash "$PSScriptRoot/linux/quick-start.sh"
} elseif ($isMac) {
    Write-Host "   macOS" -ForegroundColor Green
    Write-Host "🚀 Ejecutando script para macOS..." -ForegroundColor Yellow
    bash "$PSScriptRoot/mac/quick-start.sh"
} else {
    Write-Host "   Desconocido" -ForegroundColor Red
    Write-Host "❌ No se pudo detectar el sistema operativo" -ForegroundColor Red
    exit 1
}