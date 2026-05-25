import * as fs from 'fs/promises';
import * as path from 'path';
import { createHash } from 'crypto';

export interface CacheEntry {
    key: string;
    value: string;
    timestamp: number;
    expiresAt: number;
    functionName: string;
    filePath: string;
    provider: string;
}

export interface CacheConfig {
    ttl: number; // Time to live en milisegundos
    maxEntries: number;
    storagePath: string;
    enabled: boolean;
}

export class CacheManager {
    private cache: Map<string, CacheEntry> = new Map();
    private config: CacheConfig;
    private dirty = false;

    constructor(config?: Partial<CacheConfig>) {
        this.config = {
            ttl: 7 * 24 * 60 * 60 * 1000, // 7 días por defecto
            maxEntries: 10000,
            storagePath: path.join(process.cwd(), '.doc-cache'),
            enabled: true,
            ...config
        };
    }

    // Generar hash único para una función
    generateKey(func: any): string {
        const content = JSON.stringify({
            name: func.name,
            params: func.params,
            body: func.body.slice(0, 500), // Solo los primeros 500 chars
            file: func.file,
            returnType: func.returns
        });

        return createHash('sha256').update(content).digest('hex');
    }

    // Obtener del caché
    get(key: string): string | null {
        if (!this.config.enabled) return null;

        const entry = this.cache.get(key);
        if (!entry) return null;

        // Verificar expiración
        if (Date.now() > entry.expiresAt) {
            this.cache.delete(key);
            this.dirty = true;
            return null;
        }

        return entry.value;
    }

    // Guardar en caché
    set(key: string, value: string, func: any, provider: string): void {
        if (!this.config.enabled) return;

        // Limpiar si excede el máximo
        if (this.cache.size >= this.config.maxEntries) {
            this.evictOldest();
        }

        const entry: CacheEntry = {
            key,
            value,
            timestamp: Date.now(),
            expiresAt: Date.now() + this.config.ttl,
            functionName: func.name,
            filePath: func.file,
            provider
        };

        this.cache.set(key, entry);
        this.dirty = true;
    }

    // Obtener estadísticas del caché
    getStats() {
        const now = Date.now();
        let hits = 0;
        let misses = 0;
        let expired = 0;

        for (const entry of this.cache.values()) {
            if (entry.expiresAt > now) {
                hits++;
            } else {
                expired++;
            }
        }

        return {
            totalEntries: this.cache.size,
            validEntries: hits,
            expiredEntries: expired,
            hitRate: hits / (hits + misses) * 100,
            enabled: this.config.enabled,
            ttl: this.config.ttl
        };
    }

    // Limpiar entradas expiradas
    cleanExpired(): number {
        const now = Date.now();
        let removed = 0;

        for (const [key, entry] of this.cache.entries()) {
            if (entry.expiresAt <= now) {
                this.cache.delete(key);
                removed++;
            }
        }

        if (removed > 0) this.dirty = true;
        return removed;
    }

    // Limpiar todo el caché
    async clear(): Promise<void> {
        this.cache.clear();
        this.dirty = true;
        await this.persist();
    }

    // Eliminar entradas más antiguas
    private evictOldest(): void {
        const entries = Array.from(this.cache.entries());
        entries.sort((a, b) => a[1].timestamp - b[1].timestamp);

        // Eliminar el 10% más antiguo
        const toRemove = Math.ceil(this.config.maxEntries * 0.1);
        for (let i = 0; i < toRemove && i < entries.length; i++) {
            this.cache.delete(entries[i][0]);
        }
        this.dirty = true;
    }

    // Persistir caché a disco
    async persist(): Promise<void> {
        if (!this.dirty) return;

        try {
            await fs.mkdir(this.config.storagePath, { recursive: true });
            const filePath = path.join(this.config.storagePath, 'cache.json');

            const data = {
                version: '1.0',
                timestamp: Date.now(),
                entries: Array.from(this.cache.entries())
            };

            await fs.writeFile(filePath, JSON.stringify(data, null, 2));
            this.dirty = false;
        } catch (error) {
            console.error('Error guardando caché:', error);
        }
    }

    // Cargar caché desde disco
    async load(): Promise<void> {
        try {
            const filePath = path.join(this.config.storagePath, 'cache.json');
            const content = await fs.readFile(filePath, 'utf-8');
            const data = JSON.parse(content);

            if (data.entries && Array.isArray(data.entries)) {
                this.cache = new Map(data.entries);
                console.log(`📦 Caché cargado: ${this.cache.size} entradas`);

                // Limpiar expiradas automáticamente
                const removed = this.cleanExpired();
                if (removed > 0) {
                    console.log(`   (${removed} entradas expiradas eliminadas)`);
                }
            }
        } catch (error) {
            // No existe archivo de caché, es normal
            if ((error as any).code !== 'ENOENT') {
                console.error('Error cargando caché:', error);
            }
        }
    }

    // Buscar por nombre de función
    findByFunctionName(functionName: string): CacheEntry[] {
        const results: CacheEntry[] = [];
        for (const entry of this.cache.values()) {
            if (entry.functionName === functionName) {
                results.push(entry);
            }
        }
        return results;
    }
}