# 📚 Doc Generator Multi-IA

Generador de documentación técnica y manuales de usuario con soporte multi-IA (Gemini, OpenRouter, Claude, DeepSeek, Qwen) y IA local con Ollama. Incluye sistema de caché inteligente para evitar re-análisis.

## ✨ Características

- 🔍 **Escaneo automático** de proyectos JavaScript/TypeScript
- 🤖 **Soporte multi-IA** con fallback automático (6 proveedores)
- 💾 **Caché inteligente** para no repetir análisis
- 🏠 **IA local** con Ollama (sin internet, gratis)
- 📄 **Exportación a PDF** con un clic
- 🎨 **Detección de componentes UI** (React, Angular, Ionic)
- 📊 **Estadísticas detalladas** de proveedores y caché

## 🚀 Instalación rápida

### 1. Clonar/crear el proyecto

# Crear estructura (si ya tienes los archivos)
npm install

# O clonar desde repositorio
git clone https://github.com/tu-usuario/doc-generator-multi-ai.git
cd doc-generator-multi-ai
npm install

## COMANDOS     
# Generar documentación
doc-generator generate -i ./mi-proyecto -o ./docs

# Ver estadísticas de caché
doc-generator cache --stats

# Limpiar caché
doc-generator cache --clear

# Listar modelos de Ollama
doc-generator ollama --list

# Priorizar IA local
doc-generator generate --prefer-local

# Deshabilitar caché
doc-generator generate --no-cache


Opciones disponibles
Opción	            Descripción	                                        Default
-i, --input	        Directorio del proyecto	                            ./
-o, --output	    Directorio de salida	                            ./docs
--ai-strategy	    Estrategia: sequential, roundRobin, fastest	        sequential
--no-ai	            Deshabilitar IA	                                    false
--no-cache	        Deshabilitar caché	                                false
--clear-cache	    Limpiar caché antes de ejecutar	                    false
--prefer-local	    Priorizar Ollama local	                            false


# Secuencial (default)
node dist/cli.js generate --ai-strategy sequential

# Round robin (distribuye carga)
node dist/cli.js generate --ai-strategy roundRobin

# Más rápido (prioriza velocidad)
node dist/cli.js generate --ai-strategy fastest

💡 Tips para Windows
Usa rutas con espacios: Enciérralas en comillas dobles

powershell
node dist/cli.js generate --input "C:\Mi Proyecto\App"

## 🖥️ Soporte multiplataforma

| Sistema | Estado | Scripts | Comandos |
|---------|--------|---------|----------|
| Windows 10/11 | ✅ Total | PowerShell | `npm run quick-start:windows` |
| Linux (Ubuntu/Debian/Fedora/Arch) | ✅ Total | Bash | `npm run quick-start:unix` |
| macOS (Intel/Apple Silicon) | ✅ Total | Bash/Zsh | `npm run quick-start:mac` |
| WSL (Windows Subsystem for Linux) | ✅ Total | Bash | `npm run quick-start:unix` |

### Inicio automático (recomendado)


# Detecta automáticamente tu SO y ejecuta el script correspondiente
npm run auto

Instrucciones de uso para cada SO
-------------------------------------------------WINDOWS------------------------------------------------
# Instalación
npm install
npm run build

# Inicio rápido (recomendado)
npm run quick-start

# O manual
node dist/cli.js generate --input "C:\mi-proyecto"

# Usar auto-detector
npm run auto

--------------------------------------------------LINUX------------------------------------------------
# Instalación
npm install
npm run build

# Inicio rápido (recomendado)
npm run quick-start

# O manual
node dist/cli.js generate --input /home/user/mi-proyecto

# Usar auto-detector
npm run auto

-------------------------------------------------MACOS------------------------------------------------
# Instalación
npm install
npm run build

# Inicio rápido (recomendado)
npm run quick-start

# O manual
node dist/cli.js generate --input /Users/user/mi-proyecto

# Usar auto-detector
npm run auto

📄 Licencia
MIT - Libre para uso comercial y personal.
