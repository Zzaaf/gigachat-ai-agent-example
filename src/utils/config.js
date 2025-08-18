import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// Получаем путь к текущему файлу и директории
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Загружаем переменные окружения из корня проекта
dotenv.config({ path: path.join(__dirname, '../../.env') });

// Конфигурация приложения
export const config = {
    // GigaChat
    gigachat: {
        apiKey: process.env.GIGACHAT_API_KEY,
        model: process.env.GIGACHAT_MODEL || 'GigaChat',
        temperature: parseFloat(process.env.GIGACHAT_TEMPERATURE || '0.7'),
        maxTokens: parseInt(process.env.GIGACHAT_MAX_TOKENS || '4000'),
        timeout: parseInt(process.env.GIGACHAT_TIMEOUT || '600') * 1000, // в миллисекундах
    },

    // RAG настройки
    rag: {
        chunkSize: parseInt(process.env.RAG_CHUNK_SIZE || '1200'),
        chunkOverlap: parseInt(process.env.RAG_CHUNK_OVERLAP || '200'),
        retrievalK: parseInt(process.env.RAG_RETRIEVAL_K || '6'),
    },

    // LangSmith трассировка (опционально)
    langsmith: {
        apiKey: process.env.LANGCHAIN_API_KEY,
        endpoint: process.env.LANGCHAIN_ENDPOINT || 'https://api.smith.langchain.com',
        project: process.env.LANGCHAIN_PROJECT || 'gigachat-agent',
        tracingEnabled: process.env.LANGCHAIN_TRACING_V2 === 'true',
    },

    // Общие настройки
    app: {
        verbose: process.env.VERBOSE === 'true',
        maxAgentIterations: parseInt(process.env.MAX_AGENT_ITERATIONS || '5'),
    }
};

// Валидация обязательных настроек
export function validateConfig() {
    const errors = [];

    if (!config.gigachat.apiKey) {
        errors.push('GIGACHAT_API_KEY не установлен в переменных окружения');
    }

    if (errors.length > 0) {
        console.error('❌ Ошибки конфигурации:');
        errors.forEach(error => console.error(`   - ${error}`));
        console.error('\nСоздайте файл .env в корне проекта и добавьте необходимые переменные.');
        process.exit(1);
    }

    return true;
}
