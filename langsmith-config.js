import { Client } from 'langsmith';

// Настройка LangSmith для трассировки
export const langSmithClient = new Client({
    apiUrl: process.env.LANGCHAIN_ENDPOINT || "https://api.smith.langchain.com",
    apiKey: process.env.LANGCHAIN_API_KEY,
});

// Экспортируем настройки для использования в других файлах
export const LANGCHAIN_PROJECT = process.env.LANGCHAIN_PROJECT || "gigachat-agent";
export const LANGCHAIN_TRACING_V2 = process.env.LANGCHAIN_TRACING_V2 || "true";
