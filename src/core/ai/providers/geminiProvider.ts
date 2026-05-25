import { GoogleGenerativeAI } from '@google/generative-ai';
import { AIProvider } from '../types';

export class GeminiProvider implements AIProvider {
    name = 'Gemini';
    priority = 3;
    isAvailable = false;
    private clients: GoogleGenerativeAI[] = [];
    private currentKeyIndex = 0;
    private model: string;

    constructor(apiKeys: string[], model = 'gemini-2.0-flash-lite') {
        if (apiKeys && apiKeys.length > 0) {
            this.clients = apiKeys.map(key => new GoogleGenerativeAI(key));
            this.isAvailable = true;
            this.model = model;
        }
    }

    /* async call(prompt: string): Promise<string> {
        if (!this.isAvailable) throw new Error('Gemini no disponible');

        // Rotar entre múltiples API keys
        const client = this.clients[this.currentKeyIndex];
        this.currentKeyIndex = (this.currentKeyIndex + 1) % this.clients.length;

        try {
            const model = client.getGenerativeModel({ model: this.model });
            const result = await model.generateContent(prompt);
            return result.response.text();
        } catch (error) {
            console.error(`Error con Gemini (key ${this.currentKeyIndex}):`, error);
            throw error;
        }
    } */

    async call(prompt: string): Promise<string> {
        if (!this.isAvailable) throw new Error('Gemini no disponible');

        const totalKeys = this.clients.length;

        for (let attempt = 0; attempt < totalKeys; attempt++) {
            const keyIndex = (this.currentKeyIndex + attempt) % totalKeys;
            const client = this.clients[keyIndex];

            try {
                const model = client.getGenerativeModel({ model: this.model });
                const result = await model.generateContent(prompt);

                // Avanzar el índice solo si tuvo éxito
                this.currentKeyIndex = (keyIndex + 1) % totalKeys;
                return result.response.text();

            } catch (error: any) {
                const is429 = error?.status === 429 || error?.statusText === 'Too Many Requests';

                if (is429) {
                    console.warn(`⚠️ Gemini key ${keyIndex} sin cuota, probando siguiente...`);

                    // Extraer el retryDelay si viene en el error
                    const retryInfo = error?.errorDetails?.find(
                        (d: any) => d['@type']?.includes('RetryInfo')
                    );
                    const delaySeconds = parseInt(retryInfo?.retryDelay ?? '0');

                    if (delaySeconds > 0 && attempt === totalKeys - 1) {
                        console.warn(`⏳ Todas las keys en cooldown. Esperando ${delaySeconds}s...`);
                        await new Promise(r => setTimeout(r, delaySeconds * 1000));
                    }

                    continue; // intentar con la siguiente key
                }

                // Error distinto a 429, lanzar inmediatamente
                console.error(`Error con Gemini (key ${keyIndex}):`, error);
                throw error;
            }
        }

        throw new Error('Gemini: todas las API keys agotaron su cuota.');
    }

    getRequiredCredentials(): string[] {
        return ['GEMINI_API_KEY_1', 'GEMINI_API_KEY_2', 'GEMINI_API_KEY_3'];
    }
}