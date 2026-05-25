#!/bin/bash
# auto-detect.sh - Detecta el sistema operativo y ejecuta el script correspondiente

# Detectar SO
if [[ "$OSTYPE" == "linux-gnu"* ]]; then
    echo -e "\033[0;36m🔍 Sistema detectado: Linux\033[0m"
    
    # Detectar si es WSL
    if grep -q Microsoft /proc/version 2>/dev/null; then
        echo -e "\033[0;36m   WSL (Windows Subsystem for Linux)\033[0m"
    fi
    
    echo -e "\033[0;33m🚀 Ejecutando script para Linux...\033[0m"
    bash "$(dirname "$0")/linux/quick-start.sh"
    
elif [[ "$OSTYPE" == "darwin"* ]]; then
    echo -e "\033[0;36m🔍 Sistema detectado: macOS\033[0m"
    echo -e "\033[0;33m🚀 Ejecutando script para macOS...\033[0m"
    bash "$(dirname "$0")/mac/quick-start.sh"
    
elif [[ "$OSTYPE" == "cygwin" ]] || [[ "$OSTYPE" == "msys" ]] || [[ "$OSTYPE" == "win32" ]]; then
    echo -e "\033[0;36m🔍 Sistema detectado: Windows\033[0m"
    echo -e "\033[0;33m🚀 Ejecutando script para Windows...\033[0m"
    powershell.exe -ExecutionPolicy Bypass -File "$(dirname "$0")/windows/quick-start.ps1"
    
else
    echo -e "\033[0;31m❌ Sistema operativo no soportado: $OSTYPE\033[0m"
    exit 1
fi