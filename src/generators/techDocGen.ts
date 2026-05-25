// Opción 2: Usar require en lugar de import (más compatible)
const ejs = require('ejs');
const fs = require('fs').promises;
const path = require('path');

export class TechDocGenerator {
    async generate(functions, components, outputDir) {
        try {
            // Probar diferentes rutas posibles
            let templatePath;
            const possiblePaths = [
                path.join(__dirname, '../templates/tech/index.html'),
                path.join(__dirname, '../../templates/tech/index.html'),
                path.join(process.cwd(), 'src/templates/tech/index.html'),
                path.join(process.cwd(), 'templates/tech/index.html')
            ];
            
            for (const tryPath of possiblePaths) {
                try {
                    await fs.access(tryPath);
                    templatePath = tryPath;
                    break;
                } catch (e) {
                    // Continuar probando
                }
            }
            
            if (!templatePath) {
                throw new Error('No se encontró la plantilla HTML');
            }
            
            console.log(`📄 Plantilla encontrada: ${templatePath}`);
            
            const template = await fs.readFile(templatePath, 'utf-8');

            const html = ejs.render(template, {
                functions: functions || [],
                components: components || [],
                generatedAt: new Date().toISOString(),
                totalFunctions: (functions || []).length,
                totalComponents: (components || []).length
            });

            const outputPath = path.join(outputDir, 'tech-doc', 'index.html');
            await fs.mkdir(path.dirname(outputPath), { recursive: true });
            await fs.writeFile(outputPath, html, 'utf-8');
            
            console.log(`✅ Documentación técnica generada: ${outputPath}`);

            return outputPath;
        } catch (error) {
            console.error('Error en TechDocGenerator:', error);
            throw error;
        }
    }
}

module.exports = { TechDocGenerator };