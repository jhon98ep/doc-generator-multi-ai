#!/bin/bash
# quick-start.sh - Inicio rápido interactivo para Linux/Mac

# Colores
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
CYAN='\033[0;36m'
NC='\033[0m'

echo -e "${CYAN}"
cat << "EOF"
╔══════════════════════════════════════════════════════════════╗
║     🚀 Doc Generator Multi-IA - Inicio Rápido (Linux/Mac)    ║
║     Generador de documentación con soporte multi-IA          ║
╚══════════════════════════════════════════════════════════════╝
EOF
echo -e "${NC}"

# Verificar Node.js
if ! command -v node &> /dev/null; then
    echo -e "${RED}❌ Node.js no está instalado${NC}"
    echo -e "${YELLOW}📥 Instala con:${NC}"
    echo "   Ubuntu/Debian: sudo apt install nodejs npm"
    echo "   macOS: brew install node"
    echo "   O descarga desde: https://nodejs.org/"
    exit 1
fi

# Verificar si está compilado
if [ ! -f "dist/cli.js" ]; then
    echo -e "${YELLOW}📦 Proyecto no compilado. Compilando...${NC}"
    bash "$(dirname "$0")/build.sh"
    if [ $? -ne 0 ]; then
        echo -e "${RED}❌ Error en compilación${NC}"
        exit 1
    fi
fi

# Verificar/crear .env
if [ ! -f ".env" ]; then
    echo -e "${YELLOW}⚠️  No se encontró archivo .env${NC}"
    read -p "¿Crear archivo .env de ejemplo? (s/n) [s]: " createEnv
    if [ "$createEnv" != "n" ]; then
        cp .env.example .env
        echo -e "${GREEN}✅ Archivo .env creado${NC}"
        echo -e "${YELLOW}📝 Edita el archivo .env para agregar tus API keys${NC}"
        read -p "Presiona Enter cuando hayas terminado de editar..."
        ${EDITOR:-nano} .env
    fi
fi

# Configuración
echo -e "\n${CYAN}⚙️  Configuración:${NC}"
read -p "📁 Ruta del proyecto a documentar: " projectPath

if [ ! -d "$projectPath" ]; then
    echo -e "${RED}❌ La ruta no existe${NC}"
    exit 1
fi

read -p "📂 Directorio de salida [./output]: " outputDir
outputDir=${outputDir:-./output}

echo -e "\n${CYAN}🤖 Opciones de IA:${NC}"
read -p "¿Usar análisis con IA? (s/n) [s]: " useAI
aiFlag=""
if [ "$useAI" = "n" ]; then
    aiFlag="--no-ai"
fi

read -p "¿Usar caché? (s/n) [s]: " useCache
cacheFlag=""
if [ "$useCache" = "n" ]; then
    cacheFlag="--no-cache"
fi

read -p "Estrategia de IA (sequential/roundRobin/fastest) [sequential]: " strategy
strategy=${strategy:-sequential}

# Mostrar resumen
echo -e "\n${CYAN}📋 Resumen:${NC}"
echo -e "   Proyecto: $projectPath"
echo -e "   Salida: $outputDir"
echo -e "   Estrategia: $strategy"
echo -e "   IA: $( [ "$useAI" = "n" ] && echo 'Desactivada' || echo 'Activada' )"
echo -e "   Caché: $( [ "$useCache" = "n" ] && echo 'Desactivado' || echo 'Activado' )"

read -p "\n¿Continuar? (s/n) [s]: " confirm
if [ "$confirm" = "n" ]; then
    echo -e "${YELLOW}Cancelado${NC}"
    exit 0
fi

# Ejecutar
echo -e "\n${GREEN}🚀 Generando documentación...${NC}"
node dist/cli.js generate --input "$projectPath" --output "$outputDir" --ai-strategy "$strategy" $aiFlag $cacheFlag

if [ $? -eq 0 ]; then
    echo -e "\n${GREEN}✅ ¡Documentación generada exitosamente!${NC}"
    echo -e "${CYAN}📄 Documentación generada:${NC}"
    echo -e "   Técnica: $outputDir/tech-doc/index.html"
    echo -e "   Usuario: $outputDir/user-manual/index.html"
    
    read -p "\n¿Abrir documentación en el navegador? (s/n) [s]: " open
    if [ "$open" != "n" ]; then
        if [ -f "$outputDir/tech-doc/index.html" ]; then
            # Detectar sistema para abrir navegador
            if [[ "$OSTYPE" == "darwin"* ]]; then
                open "$outputDir/tech-doc/index.html"
            elif [[ "$OSTYPE" == "linux-gnu"* ]]; then
                xdg-open "$outputDir/tech-doc/index.html"
            fi
        fi
    fi
else
    echo -e "${RED}❌ Error al generar documentación${NC}"
fi

echo -e "\n${CYAN}Presiona Enter para salir...${NC}"
read