#!/usr/bin/env node

import { Command } from 'commander';
import { Scanner } from './core/scanner';
import { JSParser } from './core/parsers/jsParser';
import { MultiAIAnalyzer } from './core/ai/multiAIAnalyzer';
import { TechDocGenerator } from './generators/techDocGen';
import { UserManualGen } from './generators/userManualGen';
import { PDFExporter } from './generators/pdfExporter';
import * as path from 'path';
import chalk from 'chalk';
import ora from 'ora';
import dotenv from 'dotenv';

const envPath = path.resolve(process.cwd(), '.env');
dotenv.config({ path: envPath });


console.log('🔑 Variables de entorno cargadas:');
console.log(`   GROQ_API_KEYS: ${process.env.GROQ_API_KEYS ? '✅ Configurada' : '❌ No configurada'}`);
console.log(`   MISTRAL_API_KEYS: ${process.env.MISTRAL_API_KEYS ? '✅ Configurada' : '❌ No configurada'}`);
console.log(`   GEMINI_API_KEYS: ${process.env.GEMINI_API_KEYS ? '✅ Configurada' : '❌ No configurada'}`);
console.log(`   OPENAI_API_KEY: ${process.env.OPENAI_API_KEY ? '✅ Configurada' : '❌ No configurada'}`);
console.log(`   OLLAMA_API_KEY: ${process.env.OLLAMA_API_KEY ? '✅ Configurada' : '❌ No configurada'}`);
console.log(`   OPENROUTER_API_KEY: ${process.env.OPENROUTER_API_KEY ? '✅ Configurada' : '❌ No configurada'}`); 
console.log(`   CLAUDE_API_KEYS: ${process.env.CLAUDE_API_KEYS ? '✅ Configurada' : '❌ No configurada'}`);
console.log(`   DEEPSEEK_API_KEY: ${process.env.DEEPSEEK_API_KEY ? '✅ Configurada' : '❌ No configurada'}`);
console.log(`   QWEN_API_KEY: ${process.env.QWEN_API_KEY ? '✅ Configurada' : '❌ No configurada'}`);

const program = new Command();

program
    .name('doc-generator')
    .description('Generador de documentación multi-IA con caché y soporte local')
    .version('1.0.0');

// Comando principal
program
    .command('generate')
    .alias('g')
    .description('Generar documentación del proyecto')
    .option('-i, --input <path>', 'Directorio del proyecto', process.cwd())
    .option('-o, --output <path>', 'Directorio de salida', './docs')
    .option('--no-ai', 'Deshabilitar análisis con IA')
    .option('--ai-strategy <strategy>', 'Estrategia de fallback (sequential, roundRobin, fastest)', 'sequential')
    .option('--no-cache', 'Deshabilitar caché')
    .option('--clear-cache', 'Limpiar caché antes de ejecutar')
    .option('--prefer-local', 'Priorizar Ollama local sobre APIs externas')
    .action(async (options) => {
        await runGenerate(options);
    });

// Comando para gestionar caché
program
    .command('cache')
    .description('Gestionar caché de documentación')
    .option('-c, --clear', 'Limpiar caché')
    .option('-s, --stats', 'Mostrar estadísticas de caché')
    .action(async (options) => {
        const analyzer = new MultiAIAnalyzer({ cacheEnabled: true });

        if (options.clear) {
            await analyzer.clearCache();
            console.log(chalk.green('✅ Caché limpiado'));
        }

        if (options.stats) {
            const stats = await analyzer.getCacheStats();
            console.log(chalk.blue('\n📊 Estadísticas de caché:'));
            console.log(`   Entradas totales: ${stats.totalEntries}`);
            console.log(`   Entradas válidas: ${stats.validEntries}`);
            console.log(`   Entradas expiradas: ${stats.expiredEntries}`);
            console.log(`   Tasa de acierto: ${stats.hitRate.toFixed(1)}%`);
            console.log(`   TTL: ${stats.ttl / (24 * 60 * 60 * 1000)} días`);
            console.log(`   Habilitado: ${stats.enabled ? '✅ Sí' : '❌ No'}`);
        }
    });

// Comando para gestionar Ollama
program
    .command('ollama')
    .description('Gestionar modelos locales de Ollama')
    .option('-l, --list', 'Listar modelos disponibles')
    .option('-s, --switch <model>', 'Cambiar modelo activo')
    .action(async (options) => {
        const analyzer = new MultiAIAnalyzer();
        const models = await analyzer.listOllamaModels();

        if (options.list) {
            console.log(chalk.blue('\n🦙 Modelos Ollama disponibles:'));
            if (models.length === 0) {
                console.log(chalk.yellow('   No hay modelos instalados. Ejecuta: ollama pull llama2'));
            } else {
                models.forEach(m => console.log(`   - ${m}`));
            }
        }
    });

async function runGenerate(options: any) {
    console.log(chalk.blue('\n🚀 Generador de Documentación Multi-IA'));
    console.log(chalk.gray(`Input: ${options.input}`));
    console.log(chalk.gray(`Output: ${options.output}`));
    console.log(chalk.gray(`Estrategia: ${options.aiStrategy}`));
    console.log(chalk.gray(`Caché: ${options.cache !== false ? '✅ Activado' : '❌ Desactivado'}`));

    const spinner = ora('Escaneando proyecto...').start();

    try {
        // Limpiar caché si se solicita
        if (options.clearCache) {
            const tempAnalyzer = new MultiAIAnalyzer({ cacheEnabled: true });
            await tempAnalyzer.clearCache();
            spinner.text = 'Caché limpiado, escaneando proyecto...';
        }

        // Escanear archivos
        const scanner = new Scanner();
        const files = await scanner.scan(options.input);
        spinner.text = `Analizando ${files.length} archivos...`;

        // Analizar cada archivo
        const parser = new JSParser();
        const allFunctions: any[] = [];
        const allComponents: any[] = [];

        for (const file of files) {
            if (file.language !== 'unknown') {
                const { functions, components } = parser.parse(file.content, file.path);
                allFunctions.push(...functions.map(f => ({ ...f, file: file.relativePath })));
                allComponents.push(...components.map(c => ({ ...c, file: file.relativePath })));
            }
        }

        console.log(`\n📁 Encontrados: ${allFunctions.length} funciones, ${allComponents.length} componentes`);

        // Analizar con IA multi-proveedor
        if (options.ai !== false && allFunctions.length > 0) {
            console.log(chalk.gray('\n🤖 Analizando funciones con IA...'));
            spinner.stop();

            const aiAnalyzer = new MultiAIAnalyzer({
                fallbackStrategy: options.aiStrategy,
                maxRetries: 3,
                cacheEnabled: options.cache !== false
            });

            const descriptions = await aiAnalyzer.describeMultipleFunctions(allFunctions);

            for (const func of allFunctions) {
                func.description = descriptions.get(func.name) || '';
            }

            spinner.start('Generando documentación HTML...');
        } else {
            for (const func of allFunctions) {
                func.description = `Función ${func.name} del archivo ${func.file}`;
            }
            console.log(chalk.yellow('\n⚠️  IA deshabilitada o sin funciones. Usando descripciones básicas.'));
        }

        spinner.text = 'Generando documentación HTML...';

        // Generar documentación
        const techGen = new TechDocGenerator();
        const userGen = new UserManualGen();

        const techOutput = await techGen.generate(allFunctions, allComponents, options.output);
        const userOutput = await userGen.generate(allComponents, options.output);

        spinner.succeed(chalk.green('Documentación generada exitosamente'));

        console.log(`\n📚 Documentación técnica: ${chalk.cyan(techOutput)}`);
        console.log(`📖 Manual de usuario: ${chalk.cyan(userOutput)}`);

        // Exportar a PDF
        const exporter = new PDFExporter();
        console.log(chalk.gray('\n📄 Generando PDFs...'));

        await exporter.exportToPDF(
            techOutput,
            path.join(options.output, 'tech-documentation.pdf')
        );
        await exporter.exportToPDF(
            userOutput,
            path.join(options.output, 'user-manual.pdf')
        );

        console.log(chalk.green('\n✅ ¡Completado!'));
        console.log(chalk.gray('\n💡 Comandos útiles:'));
        console.log(chalk.gray('   doc-generator cache --stats   # Ver estadísticas de caché'));
        console.log(chalk.gray('   doc-generator ollama --list   # Listar modelos de Ollama'));
        console.log(chalk.gray('   doc-generator generate --clear-cache  # Limpiar caché'));

    } catch (error) {
        spinner.fail(chalk.red('Error'));
        console.error(error);
        process.exit(1);
    }
}

program.parse();