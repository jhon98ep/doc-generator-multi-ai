import Anthropic from '@anthropic-ai/sdk';
import { AIProvider } from '../types';

export class ClaudeProvider implements AIProvider {
    name = 'Claude';
    priority = 7;
    isAvailable = false;
    private clients: Anthropic[] = [];
    private currentKeyIndex = 0;
    private model: string;

    constructor(apiKeys: string[], model = 'claude-3-haiku-20240307') {
        if (apiKeys && apiKeys.length > 0) {
            this.clients = apiKeys.map(key => new Anthropic({ apiKey: key }));
            this.isAvailable = true;
            this.model = model;
        }
    }

    async call(prompt: string): Promise<string> {
        if (!this.isAvailable) throw new Error('Claude no disponible');

        const client = this.clients[this.currentKeyIndex];
        this.currentKeyIndex = (this.currentKeyIndex + 1) % this.clients.length;

        try {
            const message = await client.messages.create({
                model: this.model,
                max_tokens: 300,
                messages: [{ role: 'user', content: prompt }]
            });

            return message.content[0].type === 'text' ? message.content[0].text : '';
        } catch (error) {
            console.error(`Error con Claude:`, error);
            throw error;
        }
    }

    getRequiredCredentials(): string[] {
        return ['CLAUDE_API_KEY_1', 'CLAUDE_API_KEY_2'];
    }
}