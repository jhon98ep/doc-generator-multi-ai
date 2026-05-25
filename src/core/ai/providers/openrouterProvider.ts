import OpenAI from 'openai';
import { AIProvider } from '../types';

export class OpenRouterProvider implements AIProvider {
    name = 'OpenRouter';
    priority = 5;
    isAvailable = false;
    private client: OpenAI;
    private models: string[];
    private currentModelIndex = 0;

    constructor(apiKey: string, models: string[] = []) {
        if (apiKey) {
            this.client = new OpenAI({
                baseURL: 'https://openrouter.ai/api/v1',
                apiKey: apiKey,
                defaultHeaders: {
                    'HTTP-Referer': 'http://localhost:3000',
                    'X-Title': 'Doc Generator',
                }
            });
            this.models = models.length > 0 ? models : [
                'baidu/cobuddy:free',      // Código
                'cohere/command-r-plus:free', // General
                'google/gemini-2.0-flash-exp:free', // Rápido
                'mistralai/mistral-7b-instruct:free' // Buffer
            ];
            this.isAvailable = true;
        }
    }

    async call(prompt: string): Promise<string> {
        if (!this.isAvailable) throw new Error('OpenRouter no disponible');

        const model = this.models[this.currentModelIndex];
        this.currentModelIndex = (this.currentModelIndex + 1) % this.models.length;

        try {
            const completion = await this.client.chat.completions.create({
                model: model,
                messages: [{ role: 'user', content: prompt }],
                max_tokens: 300,
                temperature: 0.3
            });

            return completion.choices[0].message.content || '';
        } catch (error) {
            console.error(`Error con OpenRouter (model ${model}):`, error);
            throw error;
        }
    }

    getRequiredCredentials(): string[] {
        return ['OPENROUTER_API_KEY'];
    }
}