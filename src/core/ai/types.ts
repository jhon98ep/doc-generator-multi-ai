export interface AIProvider {
    name: string;
    priority: number; // 1 = más prioritario
    isAvailable: boolean;
    call(prompt: string): Promise<string>;
    getRequiredCredentials(): string[];
}

export interface AIConfig {
    providers: {
        gemini?: {
            enabled: boolean;
            apiKeys: string[]; // Múltiples keys para rotar
            model: string;
        };
        openrouter?: {
            enabled: boolean;
            apiKey: string;
            models: string[]; // Múltiples modelos gratuitos
        };
        claude?: {
            enabled: boolean;
            apiKeys: string[];
            model: string;
        };
        deepseek?: {
            enabled: boolean;
            apiKey: string;
            model: string;
        };
        qwen?: {
            enabled: boolean;
            apiKey: string;
            model: string;
        };
        groq?: {
            enabled: boolean;
            apiKeys: string[];
            model: string;
        };
        mistral?: {
            enabled: boolean;
            apiKeys: string[];
            model: string;
        };
        ollama?: {
            enabled: boolean;
            model: string;
            baseUrl: string;
        };
    };
    fallbackStrategy: 'sequential' | 'roundRobin' | 'fastest';
    maxRetries: number;
    cacheEnabled: boolean;
    forceAI?: boolean;
    cacheTTL: number; // en milisegundos
}