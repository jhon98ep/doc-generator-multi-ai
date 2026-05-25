#!/bin/bash
# build.sh - Script de compilación para Linux/Mac

# Colores para output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
CYAN='\033[0;36m'
NC='\033[0m' # No Color

echo -e "${CYAN}🔨 Compilando Doc Generator Multi-IA...${NC}"

# Verificar Node.js
if ! command -v node &> /dev/null; then
    echo -e "${RED}❌ Node.js no está instalado${NC}"
    echo -e "${YELLOW}Descárgalo de: https://nodejs.org/${NC}"
    exit 1
fi

# Verificar TypeScript
if ! command -v tsc &> /dev/null; then
    echo -e "${YELLOW}📦 Instalando TypeScript globalmente...${NC}"
    npm install -g typescript
fi

# Limpiar build anterior
if [ -d "dist" ]; then
    echo -e "${YELLOW}🧹 Limpiando build anterior...${NC}"
    rm -rf dist
fi

# Compilar
echo -e "${YELLOW}📦 Compilando TypeScript...${NC}"
npx tsc

if [ $? -eq 0 ]; then
    echo -e "${GREEN}✅ Compilación exitosa!${NC}"
    echo -e "${CYAN}📁 Archivos generados en: ./dist/${NC}"
    
    # Mostrar archivos compilados
    echo -e "\n${CYAN}📄 Archivos compilados:${NC}"
    find dist -type f | while read file; do
        echo "   - $file"
    done
else
    echo -e "${RED}❌ Error en la compilación${NC}"
    exit 1
fi