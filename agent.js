import { AgentExecutor, createOpenAIToolsAgent } from 'langchain/agents';
import { gigaChatModel } from './gigachat-integration.js';
import { tools } from './tools.js';
import { createRAGChain, addDocumentsToVectorStore } from './rag-chain.js';
import { Document } from '@langchain/core/documents';
import { langSmithClient, LANGCHAIN_PROJECT } from './langsmith-config.js';

// Системный промпт для агента
const systemPrompt = `Ты — полезный AI-ассистент, который может использовать различные инструменты для выполнения задач.

Доступные инструменты:
- web_search: Поиск информации в интернете
- read_file: Чтение содержимого файлов
- calculator: Выполнение математических вычислений
- get_time: Получение текущего времени и даты

Ты также можешь использовать RAG-цепочку для поиска информации в векторном хранилище.

Всегда отвечай на русском языке и будь полезным пользователю.`;

// Создаем агента с инструментами
export async function createAgent() {
    const agent = await createOpenAIToolsAgent({
        llm: gigaChatModel,
        tools,
        prompt: systemPrompt,
    });

    const agentExecutor = new AgentExecutor({
        agent,
        tools,
        verbose: true,
        maxIterations: 5,
    });

    return agentExecutor;
}

// Создаем RAG-цепочку
export const ragChain = createRAGChain(gigaChatModel);

// Функция для инициализации агента с примерами документов
export async function initializeAgent() {
    // Добавляем примеры документов в векторное хранилище
    const sampleDocuments = [
        new Document({
            pageContent: "GigaChat — это языковая модель от Сбера, которая может генерировать тексты, отвечать на вопросы и выполнять различные задачи.",
            metadata: { source: "gigachat_info" }
        }),
        new Document({
            pageContent: "LangChain — это фреймворк для создания приложений с языковыми моделями. Он предоставляет инструменты для работы с LLM, цепочками и агентами.",
            metadata: { source: "langchain_info" }
        }),
        new Document({
            pageContent: "RAG (Retrieval-Augmented Generation) — это техника, которая сочетает поиск информации с генерацией текста для создания более точных ответов.",
            metadata: { source: "rag_info" }
        }),
    ];

    await addDocumentsToVectorStore(sampleDocuments);

    const agent = await createAgent();

    console.log('Агент успешно инициализирован!');
    return agent;
}

// Функция для выполнения запроса пользователя
export async function processUserQuery(query, useRAG = false) {
    try {
        if (useRAG) {
            // Используем RAG-цепочку
            const result = await ragChain.invoke({ query });
            return {
                answer: result.text,
                sources: result.sourceDocuments,
                type: 'rag'
            };
        } else {
            // Используем агента с инструментами
            const agent = await createAgent();
            const result = await agent.invoke({ input: query });
            return {
                answer: result.output,
                type: 'agent'
            };
        }
    } catch (error) {
        console.error('Ошибка при обработке запроса:', error);
        return {
            answer: `Произошла ошибка: ${error.message}`,
            type: 'error'
        };
    }
}
