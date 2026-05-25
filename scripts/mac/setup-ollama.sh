#!/bin/bash
# setup-ollama.sh - Instalación de Ollama para macOS

echo -e "\033[0;36m🦙 Instalando Ollama para macOS...\033[0m"

# Verificar Homebrew
if ! command -v brew &> /dev/null; then
    echo -e "\033[0;33m📦 Instalando Homebrew...\033[0m"
    /bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"
fi

# Instalar Ollama con brew
echo -e "\033[0;33m📦 Instalando Ollama...\033[0m"
brew install ollama

# Iniciar servicio
echo -e "\033[0;33m🚀 Iniciando servicio Ollama...\033[0m"
brew services start ollama

# Esperar
sleep 3

# Descargar modelos
echo -e "\033[0;33m📦 Descargando modelos recomendados...\033[0m"
ollama pull llama2
ollama pull codellama
ollama pull mistral

echo -e "\033[0;32m✅ Ollama instalado y configurado\033[0m"
echo -e "\033[0;36m📋 Modelos disponibles:\033[0m"
ollama list