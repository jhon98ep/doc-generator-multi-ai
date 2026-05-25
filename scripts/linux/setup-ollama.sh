#!/bin/bash
# setup-ollama.sh - Instalación de Ollama para Linux

echo -e "\033[0;36m🦙 Instalando Ollama para Linux...\033[0m"

# Detectar distribución
if [ -f /etc/os-release ]; then
    . /etc/os-release
    OS=$NAME
    VER=$VERSION_ID
fi

# Instalar según distribución
case "$OS" in
    "Ubuntu"*|"Debian"*)
        echo -e "\033[0;33m📦 Instalando en Ubuntu/Debian...\033[0m"
        curl -fsSL https://ollama.com/install.sh | sh
        ;;
    "Fedora"*)
        echo -e "\033[0;33m📦 Instalando en Fedora...\033[0m"
        sudo dnf install -y ollama
        ;;
    "Arch Linux"*)
        echo -e "\033[0;33m📦 Instalando en Arch Linux...\033[0m"
        yay -S ollama
        ;;
    *)
        echo -e "\033[0;33m📦 Instalación genérica...\033[0m"
        curl -fsSL https://ollama.com/install.sh | sh
        ;;
esac

# Iniciar servicio
echo -e "\033[0;33m🚀 Iniciando servicio Ollama...\033[0m"
sudo systemctl start ollama
sudo systemctl enable ollama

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