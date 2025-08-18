// RAG (Retrieval-Augmented Generation) модуль
// Использует GigaChat для эмбеддингов и векторное хранилище в памяти
import { MemoryVectorStore } from 'langchain/vectorstores/memory';
import { Document } from 'langchain/document';
import { RecursiveCharacterTextSplitter } from 'langchain/text_splitter';
import { GigaChatEmbeddingsAdapter, callGigaChat } from '../utils/gigachat.js';
import { config } from '../utils/config.js';

// Инициализация эмбеддингов
const embeddings = new GigaChatEmbeddingsAdapter();

// Текущее векторное хранилище в памяти
let vectorStore = null;

// Соответствие fileId -> список документов
const fileIdToDocIds = new Map();

// Текстовый сплиттер для разбиения документов
const textSplitter = new RecursiveCharacterTextSplitter({
    chunkSize: config.rag.chunkSize,
    chunkOverlap: config.rag.chunkOverlap,
    separators: ['\n\n', '\n', '. ', ', ', ' ', ''],
});

/**
 * Сброс векторного хранилища
 */
export function resetVectorStore() {
    vectorStore = null;
    fileIdToDocIds.clear();
    console.log('✅ Векторное хранилище сброшено');
}

/**
 * Добавление документов в векторное хранилище
 * @param {Array<Document>} documents - Массив документов LangChain
 * @returns {Promise<Array<string>>} - ID добавленных документов
 */
export async function addDocumentsToVectorStore(documents) {
    try {
        // Разбиваем документы на чанки
        const splitDocs = await textSplitter.splitDocuments(documents);

        // Инициализируем хранилище, если его нет
        if (!vectorStore) {
            vectorStore = await MemoryVectorStore.fromDocuments(splitDocs, embeddings);
            console.log(`✅ Векторное хранилище инициализировано с ${splitDocs.length} документами`);
        } else {
            await vectorStore.addDocuments(splitDocs);
            console.log(`✅ Добавлено ${splitDocs.length} документов в векторное хранилище`);
        }

        // Создаем ID для документов
        const ids = splitDocs.map((doc, index) => {
            const source = doc.metadata?.source || 'unknown';
            return `${source}:${Date.now()}:${index}`;
        });

        return ids;
    } catch (error) {
        console.error('Ошибка при добавлении документов:', error);
        throw error;
    }
}

/**
 * Добавление текстового файла в векторное хранилище
 * @param {Object} params - Параметры файла
 * @param {string} params.fileId - ID файла
 * @param {string} params.originalName - Оригинальное имя файла
 * @param {string} params.content - Содержимое файла
 * @returns {Promise<Array<string>>} - ID добавленных чанков
 */
export async function addFileToVectorStore({ fileId, originalName, content }) {
    if (!content || typeof content !== 'string') {
        console.warn('⚠️ Пустое содержимое файла');
        return [];
    }

    // Создаем документ из файла
    const document = new Document({
        pageContent: content,
        metadata: {
            fileId,
            originalName,
            source: originalName,
            timestamp: new Date().toISOString(),
        }
    });

    // Добавляем документ в хранилище
    const ids = await addDocumentsToVectorStore([document]);

    // Сохраняем соответствие
    fileIdToDocIds.set(fileId, ids);

    return ids;
}

/**
 * Поиск релевантных фрагментов
 * @param {string} query - Поисковый запрос
 * @param {number} k - Количество результатов
 * @returns {Promise<Array>} - Массив релевантных фрагментов
 */
export async function retrieveRelevant(query, k = null) {
    if (!vectorStore) {
        console.warn('⚠️ Векторное хранилище не инициализировано');
        return [];
    }

    try {
        const retrievalK = k || config.rag.retrievalK;
        const results = await vectorStore.similaritySearch(query, retrievalK);

        // Форматируем результаты
        return results.map(doc => ({
            text: doc.pageContent,
            metadata: doc.metadata || {},
            score: doc.score || null,
        }));
    } catch (error) {
        console.error('Ошибка при поиске:', error);
        return [];
    }
}

/**
 * RAG-цепочка для ответов на вопросы
 * @param {string} query - Вопрос пользователя
 * @param {Object} options - Дополнительные опции
 * @returns {Promise<Object>} - Ответ и источники
 */
export async function ragChain(query, options = {}) {
    try {
        // Получаем релевантные документы
        const relevantDocs = await retrieveRelevant(query, options.k);

        if (relevantDocs.length === 0) {
            return {
                answer: 'К сожалению, я не нашел релевантной информации для ответа на ваш вопрос.',
                sources: [],
                type: 'rag_no_results'
            };
        }

        // Формируем контекст из найденных документов
        const context = relevantDocs
            .map((doc, index) => `[${index + 1}] ${doc.text}`)
            .join('\n\n');

        // Формируем промпт для GigaChat
        const systemPrompt = `Ты — полезный AI-ассистент. Используй предоставленный контекст для ответа на вопрос пользователя.
        
Контекст:
${context}

Инструкции:
1. Отвечай только на основе предоставленного контекста
2. Если в контексте нет информации для ответа, скажи об этом
3. Будь точным и лаконичным
4. Используй русский язык`;

        const messages = [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: query }
        ];

        // Получаем ответ от GigaChat
        const answer = await callGigaChat(messages, options);

        return {
            answer,
            sources: relevantDocs,
            type: 'rag'
        };
    } catch (error) {
        console.error('Ошибка в RAG-цепочке:', error);
        return {
            answer: `Произошла ошибка при обработке запроса: ${error.message}`,
            sources: [],
            type: 'error'
        };
    }
}

/**
 * Удаление файла из векторного хранилища
 * @param {string} fileId - ID файла для удаления
 */
export function removeFileFromVectorStore(fileId) {
    if (!fileIdToDocIds.has(fileId)) {
        console.warn(`⚠️ Файл ${fileId} не найден в хранилище`);
        return;
    }

    fileIdToDocIds.delete(fileId);
    console.log(`✅ Файл ${fileId} помечен для удаления. Требуется пересборка индекса.`);

    // В MemoryVectorStore нет прямого удаления, требуется пересборка
    // Это ограничение текущей реализации
}

/**
 * Инициализация RAG с примерами документов
 */
export async function initializeRAG() {
    console.log('📚 Инициализация RAG-системы...');

    // Добавляем базовые документы о системе
    const systemDocs = [
        new Document({
            pageContent: 'GigaChat — это языковая модель от Сбера, которая может генерировать тексты на русском языке, отвечать на вопросы, выполнять различные задачи обработки текста, создавать контент и помогать в программировании.',
            metadata: { source: 'system_info', topic: 'gigachat' }
        }),
        new Document({
            pageContent: 'LangChain — это фреймворк для разработки приложений с языковыми моделями. Он предоставляет инструменты для создания цепочек, агентов, работы с векторными хранилищами и интеграции с различными LLM.',
            metadata: { source: 'system_info', topic: 'langchain' }
        }),
        new Document({
            pageContent: 'RAG (Retrieval-Augmented Generation) — это техника, которая комбинирует поиск информации с генерацией текста. Сначала система находит релевантные документы из базы знаний, затем использует их как контекст для генерации точного ответа.',
            metadata: { source: 'system_info', topic: 'rag' }
        }),
        new Document({
            pageContent: 'Векторное хранилище — это база данных, оптимизированная для хранения и поиска векторных представлений (эмбеддингов) текста. Оно позволяет находить семантически похожие документы на основе их смыслового содержания.',
            metadata: { source: 'system_info', topic: 'vector_store' }
        }),
        new Document({
            pageContent: 'AI-агент — это автономная система, которая может выполнять задачи, используя различные инструменты и принимая решения на основе контекста. Агент может планировать действия, вызывать функции и обрабатывать результаты.',
            metadata: { source: 'system_info', topic: 'ai_agent' }
        }),
    ];

    await addDocumentsToVectorStore(systemDocs);
    console.log('✅ RAG-система инициализирована');

    return true;
}
