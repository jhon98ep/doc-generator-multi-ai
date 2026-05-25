import OpenAI from 'openai';
import { AIProvider } from '../types';

export class DeepSeekProvider implements AIProvider {
    name = 'DeepSeek';
    priority = 4;
    isAvailable = false;
    private client: OpenAI;
    private model: string;

    constructor(apiKey: string, model = 'deepseek-chat') {
        if (apiKey) {
            this.client = new OpenAI({
                baseURL: 'https://api.deepseek.com',
                apiKey: apiKey
            });
            this.isAvailable = true;
            this.model = model;
        }
    }

    async call(prompt: string): Promise<string> {
        if (!this.isAvailable) throw new Error('DeepSeek no disponible');

        try {
            const completion = await this.client.chat.completions.create({
                model: this.model,
                messages: [{ role: 'user', content: prompt }],
                max_tokens: 300,
                temperature: 0.3
            });

            return completion.choices[0].message.content || '';
        } catch (error) {
            console.error('Error con DeepSeek:', error);
            throw error;
        }
    }

    getRequiredCredentials(): string[] {
        return ['DEEPSEEK_API_KEY'];
    }
}