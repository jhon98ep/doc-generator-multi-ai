import Groq from 'groq-sdk';
import { AIProvider } from '../types';

export class GroqProvider implements AIProvider {
    name = 'Groq';
    priority = 1;
    isAvailable = false;
    private clients: Groq[] = [];
    private currentKeyIndex = 0;
    private model: string;

    constructor(apiKeys: string[], model = 'llama-3.3-70b-versatile') {
        if (apiKeys && apiKeys.length > 0) {
            this.clients = apiKeys.map(key => new Groq({ apiKey: key }));
            this.isAvailable = true;
            this.model = model;
        }
    }

    async call(prompt: string): Promise<string> {
        if (!this.isAvailable) throw new Error('Groq no disponible');

        const totalKeys = this.clients.length;

        for (let attempt = 0; attempt < totalKeys; attempt++) {
            const keyIndex = (this.currentKeyIndex + attempt) % totalKeys;
            const client = this.clients[keyIndex];

            try {
                const completion = await client.chat.completions.create({
                    model: this.model,
                    max_tokens: 1024,
                    messages: [{ role: 'user', content: prompt }]
                });

                this.currentKeyIndex = (keyIndex + 1) % totalKeys;
                return completion.choices[0]?.message?.content ?? '';

            } catch (error: any) {
                const is429 = error?.status === 429;

                if (is429) {
                    console.warn(`⚠️ Groq key ${keyIndex} sin cuota, probando siguiente...`);
                    continue;
                }

                console.error(`Error con Groq (key ${keyIndex}):`, error);
                throw error;
            }
        }

        throw new Error('Groq: todas las API keys agotaron su cuota.');
    }

    getRequiredCredentials(): string[] {
        return ['GROQ_API_KEY_1', 'GROQ_API_KEY_2', 'GROQ_API_KEY_3'];
    }
}