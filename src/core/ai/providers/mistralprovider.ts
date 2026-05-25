//import { Mistral } from '@mistralai/mistralai';
import { AIProvider } from '../types';

export class MistralProvider implements AIProvider {
    name = 'Mistral';
    priority = 2;
    isAvailable = false;
    private clients: any[] = [];
    private currentKeyIndex = 0;
    private model: string;

    constructor(apiKeys: string[], model = 'mistral-small-latest') {
        if (apiKeys && apiKeys.length > 0) {
            /* this.clients = apiKeys.map(key => new Mistral({ apiKey: key }));
            this.isAvailable = true;
            this.model = model; */
            this.initClients(apiKeys, model);
        }
    }

    private async initClients(apiKeys: string[], model: string) {
        try {
            // Importación dinámica para ESM
            const { Mistral } = await import('@mistralai/mistralai');
            
            this.clients = apiKeys.map(key => new Mistral({ apiKey: key }));
            this.isAvailable = true;
            this.model = model;
            console.log(`✅ Mistral inicializado con ${apiKeys.length} API keys`);
        } catch (error) {
            console.error('❌ Error cargando Mistral:', error);
            this.isAvailable = false;
        }
    }

    async call(prompt: string): Promise<string> {
        if (!this.isAvailable) throw new Error('Mistral no disponible');

        if (this.clients.length === 0) {
            throw new Error('Mistral: clientes no inicializados');
        }
        
        const totalKeys = this.clients.length;

        for (let attempt = 0; attempt < totalKeys; attempt++) {
            const keyIndex = (this.currentKeyIndex + attempt) % totalKeys;
            const client = this.clients[keyIndex];

            try {
                const response = await client.chat.complete({
                    model: this.model,
                    maxTokens: 1024,
                    messages: [{ role: 'user', content: prompt }]
                });

                this.currentKeyIndex = (keyIndex + 1) % totalKeys;
                const content = response.choices?.[0]?.message?.content;
                return typeof content === 'string' ? content : '';

            } catch (error: any) {
                const is429 = error?.statusCode === 429 || error?.status === 429;

                if (is429) {
                    console.warn(`⚠️ Mistral key ${keyIndex} sin cuota, probando siguiente...`);
                    continue;
                }

                console.error(`Error con Mistral (key ${keyIndex}):`, error);
                throw error;
            }
        }

        throw new Error('Mistral: todas las API keys agotaron su cuota.');
    }

    getRequiredCredentials(): string[] {
        return ['MISTRAL_API_KEY_1', 'MISTRAL_API_KEY_2'];
    }
}