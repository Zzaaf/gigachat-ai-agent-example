// Клиент GigaChat и HTTPS-настройки
import GigaChat from 'gigachat';
import { Agent } from 'node:https';
import { config } from './config.js';

// HTTPS-агент для работы с самоподписанными сертификатами
// ВНИМАНИЕ: rejectUnauthorized=false предназначен для специфических окружений.
// Для продакшена используйте проверку сертификатов по умолчанию.
export const httpsAgent = new Agent({
    rejectUnauthorized: false,
});

// Клиент GigaChat
export const gigaChatClient = new GigaChat({
    timeout: config.gigachat.timeout,
    model: config.gigachat.model,
    credentials: config.gigachat.apiKey,
    httpsAgent,
});

// Адаптер эмбеддингов GigaChat под интерфейс LangChain
export class GigaChatEmbeddingsAdapter {
    constructor() {
        this.client = gigaChatClient;
    }

    async embedDocuments(texts) {
        try {
            const response = await this.client.embeddings(texts);
            return response.data.map(item => item.embedding);
        } catch (error) {
            console.error('Ошибка при создании эмбеддингов документов:', error);
            throw error;
        }
    }

    async embedQuery(text) {
        try {
            const response = await this.client.embeddings([text]);
            return response.data[0].embedding;
        } catch (error) {
            console.error('Ошибка при создании эмбеддинга запроса:', error);
            throw error;
        }
    }
}

// Функция для прямого вызова GigaChat
export async function callGigaChat(messages, options = {}) {
    try {
        const response = await gigaChatClient.chat({
            messages,
            temperature: options.temperature || config.gigachat.temperature,
            max_tokens: options.maxTokens || config.gigachat.maxTokens,
            stream: options.stream || false,
        });

        return response.choices[0].message.content;
    } catch (error) {
        console.error('Ошибка при вызове GigaChat:', error);
        throw error;
    }
}
