import { AIProvider } from '../types';
import { spawn } from 'child_process';
import axios from 'axios';

export interface OllamaConfig {
    baseUrl: string;
    model: string;
    timeout: number;
}

export class OllamaProvider implements AIProvider {
    name = 'Ollama (Local)';
    priority = 6; // Prioridad más baja (fallback local)
    isAvailable = false;
    private config: OllamaConfig;
    private models: string[] = [];
    private currentModelIndex = 0;

    constructor(config?: Partial<OllamaConfig>) {
        this.config = {
            baseUrl: config?.baseUrl || process.env.OLLAMA_URL || 'http://localhost:11434',
            model: config?.model || process.env.OLLAMA_MODEL || 'llama2',
            timeout: config?.timeout || 30000
        };

        this.checkAvailability();
    }

    private async checkAvailability() {
        try {
            // Verificar si Ollama está corriendo
            const response = await axios.get(`${this.config.baseUrl}/api/tags`, {
                timeout: 5000
            });

            if (response.data && response.data.models) {
                this.models = response.data.models.map((m: any) => m.name);
                this.isAvailable = this.models.length > 0;

                // Verificar si el modelo específico existe
                if (!this.models.includes(this.config.model)) {
                    console.warn(`⚠️  Modelo ${this.config.model} no encontrado. Usando ${this.models[0] || 'ninguno'}`);
                    this.config.model = this.models[0] || this.config.model;
                }

                if (this.isAvailable) {
                    console.log(`✅ Ollama disponible con ${this.models.length} modelos`);
                }
            }
        } catch (error) {
            this.isAvailable = false;
            console.log(`⚠️  Ollama no disponible: ${error instanceof Error ? error.message : 'desconocido'}`);
        }
    }

    async call(prompt: string): Promise<string> {
        if (!this.isAvailable) {
            throw new Error('Ollama no está disponible. Ejecuta "ollama serve" primero.');
        }

        try {
            const response = await axios.post(
                `${this.config.baseUrl}/api/generate`,
                {
                    model: this.config.model,
                    prompt: prompt,
                    stream: false,
                    options: {
                        temperature: 0.3,
                        top_p: 0.9,
                        max_tokens: 300
                    }
                },
                {
                    timeout: this.config.timeout
                }
            );

            if (response.data && response.data.response) {
                return response.data.response.trim();
            } else {
                throw new Error('Respuesta vacía de Ollama');
            }
        } catch (error) {
            console.error('Error llamando a Ollama:', error);
            throw error;
        }
    }

    async listModels(): Promise<string[]> {
        if (!this.isAvailable) return [];
        return this.models;
    }

    async switchModel(modelName: string): Promise<boolean> {
        if (this.models.includes(modelName)) {
            this.config.model = modelName;
            return true;
        }
        return false;
    }

    getRequiredCredentials(): string[] {
        return []; // Ollama no requiere API key
    }
}