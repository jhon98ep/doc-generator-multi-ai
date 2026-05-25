import { AIProvider, AIConfig } from './types';
import { GeminiProvider } from './providers/geminiProvider';
import { OpenRouterProvider } from './providers/openrouterProvider';
import { ClaudeProvider } from './providers/claudeProvider';
import { DeepSeekProvider } from './providers/deepseekProvider';
import { QwenProvider } from './providers/qwenProvider';
import { OllamaProvider } from './providers/ollamaProvider';
import { MistralProvider } from './providers/mistralprovider';
import { GroqProvider } from './providers/groqprovider';
import { CacheManager } from './cache/cacheManager';
import { FunctionInfo } from '../parsers/jsParser';
import * as crypto from 'crypto';

export class MultiAIAnalyzer {
    private providers: AIProvider[] = [];
    private config: AIConfig;
    private cache: CacheManager;
    private stats: Map<string, { success: number; fail: number; avgTime: number }> = new Map();
    private cacheHits = 0;
    private cacheMisses = 0;

    constructor(config?: Partial<AIConfig>) {
        this.config = {
            providers: {
                gemini: { enabled: true, apiKeys: [], model: 'gemini-2.0-flash-lite' },
                openrouter: { enabled: true, apiKey: '', models: [] },
                claude: { enabled: true, apiKeys: [], model: 'claude-3-haiku-20240307' },
                deepseek: { enabled: true, apiKey: '', model: 'deepseek-chat' },
                qwen: { enabled: true, apiKey: '', model: 'qwen-turbo' },
                mistral: { enabled: true, apiKeys: [], model: 'mistral-small-latest' },
                groq: { enabled: true, apiKeys: [], model: 'llama-3.3-70b-versatile' },
                ollama: { enabled: true, model: 'llama2', baseUrl: 'http://localhost:11434' }
            },
            fallbackStrategy: 'sequential',
            maxRetries: 3,
            cacheEnabled: true,
            cacheTTL: 7 * 24 * 60 * 60 * 1000, // 7 días
            ...config
        };

        // Inicializar caché
        this.cache = new CacheManager({
            enabled: this.config.cacheEnabled !== false,
            ttl: this.config.cacheTTL || 7 * 24 * 60 * 60 * 1000
        });

        this.initializeProviders();
        this.loadCache();
    }

    private async loadCache() {
        await this.cache.load();
    }

    private initializeProviders() {
        const providers: AIProvider[] = [];

        // Groq
        const groqKeys = this.getEnvArray('GROQ_API_KEYS');
        console.log(`🔑 Groq keys encontradas: ${groqKeys.length}`);
        if (this.config.providers.groq?.enabled && groqKeys.length > 0) {
            providers.push(new GroqProvider(groqKeys, this.config.providers.groq.model));
            console.log('   ✅ Groq habilitado');
        } else {
            console.log('   ⚠️ Groq no disponible (faltan API keys)');
        }

        // Mistral
        const mistralKeys = this.getEnvArray('MISTRAL_API_KEYS');
        console.log(`🔑 Mistral keys encontradas: ${mistralKeys.length}`);
        if (this.config.providers.mistral?.enabled && mistralKeys.length > 0) {
            providers.push(new MistralProvider(mistralKeys, this.config.providers.mistral.model));
            console.log('   ✅ Mistral habilitado');
        } else {
            console.log('   ⚠️ Mistral no disponible (faltan API keys)');
        }

        // Gemini
        const geminiKeys = this.getEnvArray('GEMINI_API_KEYS');
        console.log(`🔑 Gemini keys encontradas: ${geminiKeys.length}`);
        if (this.config.providers.gemini?.enabled && geminiKeys.length > 0) {
            providers.push(new GeminiProvider(geminiKeys, this.config.providers.gemini.model));
            console.log('   ✅ Gemini habilitado');
        } else {
            console.log('   ⚠️ Gemini no disponible (faltan API keys)');
        }

        // OpenRouter
        const openrouterKey = process.env.OPENROUTER_API_KEY || this.config.providers.openrouter?.apiKey;
        console.log(`🔑 OpenRouter key encontrada: ${!!openrouterKey}`);
        if (this.config.providers.openrouter?.enabled && openrouterKey) {
            providers.push(new OpenRouterProvider(openrouterKey, this.config.providers.openrouter.models));
            console.log('   ✅ OpenRouter habilitado');
        } else {
            console.log('   ⚠️ OpenRouter no disponible (falta API key)');
        }

        // Claude
        const claudeKeys = this.getEnvArray('CLAUDE_API_KEYS');
        console.log(`🔑 Claude keys encontradas: ${claudeKeys.length}`);
        if (this.config.providers.claude?.enabled && claudeKeys.length > 0) {
            providers.push(new ClaudeProvider(claudeKeys, this.config.providers.claude.model));
            console.log('   ✅ Claude habilitado');
        } else {
            console.log('   ⚠️ Claude no disponible (faltan API keys)');
        }

        // DeepSeek
        const deepseekKey = process.env.DEEPSEEK_API_KEY || this.config.providers.deepseek?.apiKey;
        console.log(`🔑 DeepSeek key encontrada: ${!!deepseekKey}`);
        if (this.config.providers.deepseek?.enabled && deepseekKey) {
            providers.push(new DeepSeekProvider(deepseekKey, this.config.providers.deepseek.model));
            console.log('   ✅ DeepSeek habilitado');
        } else {
            console.log('   ⚠️ DeepSeek no disponible (falta API key)');
        }

        // Qwen
        const qwenKey = process.env.QWEN_API_KEY || this.config.providers.qwen?.apiKey;
        console.log(`🔑 Qwen key encontrada: ${!!qwenKey}`);
        if (this.config.providers.qwen?.enabled && qwenKey) {
            providers.push(new QwenProvider(qwenKey, this.config.providers.qwen.model));
            console.log('   ✅ Qwen habilitado');
        } else {
            console.log('   ⚠️ Qwen no disponible (falta API key)');
        }

        // Ollama (siempre disponible como fallback local)
        if (this.config.providers.ollama?.enabled !== false) {
            const ollamaProvider = new OllamaProvider({
                model: this.config.providers.ollama?.model || 'llama2',
                baseUrl: this.config.providers.ollama?.baseUrl
            });
            providers.push(ollamaProvider);
        }

        // Ordenar por prioridad (Ollama será el último por su prioridad más alta numéricamente)
        this.providers = providers.sort((a, b) => a.priority - b.priority);

        console.log(`🤖 Inicializados ${this.providers.length} proveedores IA:`);
        this.providers.forEach(p => console.log(`   - ${p.name} (prioridad ${p.priority})`));
    }

    private getEnvArray(varName: string): string[] {
        const value = process.env[varName];
        if (!value) return [];
        if (value.includes(',')) return value.split(',').map(k => k.trim());
        if (value.startsWith('[')) return JSON.parse(value);
        return [value];
    }

    async describeFunction(func: FunctionInfo): Promise<string> {
        // 1. Verificar comentarios existentes
        /* if (!this.config.forceAI && func.comments && func.comments.length > 0) {
            const commentDesc = this.extractFromComments(func.comments);
            console.log(`   📝 ${func.name} tiene ${func.comments.length} comentario(s): "${commentDesc?.substring(0, 50)}..."`);
            if (commentDesc && commentDesc.length > 10 && commentDesc.length < 300) {
                console.log(`   💬 Usando comentario EXISTENTE para ${func.name} (NO se usa IA)`);
                return `📝 ${commentDesc}`;
            }
        } */

        console.log(`   🤖 No hay comentarios útiles, usando IA para ${func.name}`);

        // 2. Verificar caché
        const cacheKey = this.cache.generateKey(func);
        const cached = this.cache.get(cacheKey);

        if (cached) {
            this.cacheHits++;
            console.log(`   💾 Cache hit para ${func.name}`);
            return cached;
        }

        this.cacheMisses++;

        // 3. Probar proveedores IA
        const prompt = this.buildPrompt(func);
        let lastError: Error | null = null;

        for (let attempt = 0; attempt < this.config.maxRetries; attempt++) {
            for (const provider of this.getOrderedProviders()) {
                try {
                    const startTime = Date.now();
                    const result = await provider.call(prompt);
                    const elapsed = Date.now() - startTime;

                    this.updateStats(provider.name, true, elapsed);

                    const cleaned = this.cleanResult(result);
                    if (cleaned && cleaned.length > 10) {
                        const finalResult = `🤖 [${provider.name}] ${cleaned}`;

                        // Guardar en caché
                        this.cache.set(cacheKey, finalResult, func, provider.name);

                        return finalResult;
                    }
                } catch (error) {
                    lastError = error as Error;
                    this.updateStats(provider.name, false, 0);

                    // Log detallado del error
                    const errorMsg = error instanceof Error ? error.message : 'Error desconocido';
                    console.warn(`   ⚠️ Fallo con ${provider.name}: ${errorMsg.substring(0, 100)}`);
                }
            }

            if (attempt < this.config.maxRetries - 1) {
                const waitTime = 2000 * (attempt + 1);
                console.log(`   🔄 Reintentando en ${waitTime / 1000}s...`);
                await new Promise(resolve => setTimeout(resolve, waitTime));
            }
        }

        // 4. Fallback final
        const genericDesc = this.generateGenericDescription(func);

        // Guardar también el fallback en caché para no repetir análisis fallidos
        this.cache.set(cacheKey, genericDesc, func, 'fallback');

        if (lastError) {
            console.warn(`   ❌ Todos los proveedores fallaron para ${func.name}: ${lastError.message}`);
        }

        return genericDesc;
    }

    private getOrderedProviders(): AIProvider[] {
        switch (this.config.fallbackStrategy) {
            case 'roundRobin':
                return [...this.providers].sort(() => Math.random() - 0.5);
            case 'fastest':
                return [...this.providers].sort((a, b) => {
                    const statA = this.stats.get(a.name);
                    const statB = this.stats.get(b.name);
                    const timeA = statA?.avgTime || Infinity;
                    const timeB = statB?.avgTime || Infinity;
                    return timeA - timeB;
                });
            default:
                return this.providers;
        }
    }

    private buildPrompt(func: FunctionInfo): string {
        return `Eres un experto documentando código. Analiza esta función y responde SOLO con una descripción de qué hace, en español, máximo 2 oraciones, sin introducciones ni conclusiones.

Nombre: ${func.name}
Parámetros: ${func.params.join(', ') || 'ninguno'}
Retorna: ${func.returns || 'void'}
Archivo: ${func.file}
Código:
\`\`\`
${func.body.slice(0, 600)}
\`\`\`

Descripción:`;
    }

    private extractFromComments(comments: string[]): string {
        for (const comment of comments) {
            let cleaned = comment.replace(/[@*]/g, '').trim();

            // Buscar descripción antes de @param
            const match = cleaned.match(/^([^@]+)/);
            if (match && match[1].length > 20) {
                return match[1].trim().substring(0, 200);
            }

            if (cleaned.length > 20 && !cleaned.includes('param') && !cleaned.includes('returns')) {
                return cleaned.substring(0, 200);
            }
        }
        return '';
    }

    private cleanResult(result: string): string {
        return result
            .replace(/^(descripción:|respuesta:|aquí tienes:|claro|te ayudo)/i, '')
            .replace(/[\n\r]+/g, ' ')
            .trim()
            .substring(0, 250);
    }

    private generateGenericDescription(func: FunctionInfo): string {
        const paramDesc = func.params.length > 0
            ? `recibe ${func.params.length} parámetro(s)`
            : 'no recibe parámetros';
        const returnDesc = func.returns
            ? ` y retorna ${func.returns}`
            : '';
        return `Función ${func.name} que ${paramDesc}${returnDesc}.`;
    }

    private updateStats(providerName: string, success: boolean, timeMs: number) {
        const stat = this.stats.get(providerName) || { success: 0, fail: 0, avgTime: 0 };
        if (success) {
            stat.success++;
            stat.avgTime = (stat.avgTime * (stat.success - 1) + timeMs) / stat.success;
        } else {
            stat.fail++;
        }
        this.stats.set(providerName, stat);
    }

    async describeMultipleFunctions(functions: FunctionInfo[]): Promise<Map<string, string>> {
        const results = new Map();
        const batchSize = 5; // Procesar de a 5

        console.log(`\n📊 Analizando ${functions.length} funciones...`);
        console.log(`   📦 Caché: ${this.cache.getStats().validEntries} entradas válidas`);

        for (let i = 0; i < functions.length; i += batchSize) {
            const batch = functions.slice(i, i + batchSize);
            const promises = batch.map(f => this.describeFunction(f));
            const descriptions = await Promise.all(promises);

            batch.forEach((func, idx) => {
                results.set(func.name, descriptions[idx]);
                const percent = ((i + idx + 1) / functions.length * 100).toFixed(1);
                process.stdout.write(`\r   Progreso: ${i + idx + 1}/${functions.length} (${percent}%)`);
            });

            if (i + batchSize < functions.length) {
                await new Promise(resolve => setTimeout(resolve, 1000));
            }
        }

        console.log('\n');
        this.printStats();

        // Persistir caché
        await this.cache.persist();

        return results;
    }

    private printStats() {
        console.log('\n📈 Estadísticas:');
        console.log(`   💾 Caché: ${this.cacheHits} hits, ${this.cacheMisses} misses (${(this.cacheHits / (this.cacheHits + this.cacheMisses) * 100).toFixed(1)}% efectividad)`);

        console.log('\n   🤖 Proveedores IA:');
        for (const [name, stat] of this.stats.entries()) {
            const successRate = (stat.success / (stat.success + stat.fail) * 100).toFixed(1);
            console.log(`      ${name}: ${stat.success} éxitos, ${stat.fail} fallos (${successRate}% éxito) - ${stat.avgTime.toFixed(0)}ms promedio`);
        }

        const cacheStats = this.cache.getStats();
        console.log(`\n   💿 Caché en disco: ${cacheStats.validEntries} entradas (${(cacheStats.hitRate).toFixed(1)}% tasa de acierto teórica)`);
    }

    // Métodos públicos para gestión de caché
    async clearCache(): Promise<void> {
        await this.cache.clear();
        console.log('🗑️  Caché limpiado completamente');
    }

    async getCacheStats() {
        return this.cache.getStats();
    }

    async listOllamaModels(): Promise<string[]> {
        const ollamaProvider = this.providers.find(p => p.name.includes('Ollama')) as OllamaProvider;
        if (ollamaProvider) {
            return ollamaProvider.listModels();
        }
        return [];
    }
}