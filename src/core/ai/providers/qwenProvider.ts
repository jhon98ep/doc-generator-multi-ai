import OpenAI from 'openai';
import { AIProvider } from '../types';

export class QwenProvider implements AIProvider {
    name = 'Qwen';
    priority = 8;
    isAvailable = false;
    private client: OpenAI;
    private model: string;

    constructor(apiKey: string, model = 'qwen-turbo') {
        if (apiKey) {
            this.client = new OpenAI({
                baseURL: 'https://dashscope.aliyuncs.com/compatible-mode/v1',
                apiKey: apiKey
            });
            this.isAvailable = true;
            this.model = model;
        }
    }

    async call(prompt: string): Promise<string> {
        if (!this.isAvailable) throw new Error('Qwen no disponible');

        try {
            const completion = await this.client.chat.completions.create({
                model: this.model,
                messages: [{ role: 'user', content: prompt }],
                max_tokens: 300
            });

            return completion.choices[0].message.content || '';
        } catch (error) {
            console.error('Error con Qwen:', error);
            throw error;
        }
    }

    getRequiredCredentials(): string[] {
        return ['QWEN_API_KEY'];
    }
}