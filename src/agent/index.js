// Основной AI-агент на базе GigaChat
import { AgentExecutor, createOpenAIToolsAgent } from 'langchain/agents';
import { ChatPromptTemplate, MessagesPlaceholder } from '@langchain/core/prompts';
import { BufferMemory } from 'langchain/memory';
import { gigaChatModel } from '../utils/gigachat-langchain.js';
import { tools, getToolsDescription } from '../tools/index.js';
import { ragChain, initializeRAG } from '../rag/index.js';
import { config } from '../utils/config.js';

/**
 * Класс AI-агента
 */
export class GigaChatAgent {
    constructor(options = {}) {
        this.model = options.model || gigaChatModel;
        this.tools = options.tools || tools;
        this.verbose = options.verbose !== undefined ? options.verbose : config.app.verbose;
        this.maxIterations = options.maxIterations || config.app.maxAgentIterations;
        this.memory = null;
        this.executor = null;
        this.initialized = false;
    }

    /**
     * Инициализация агента
     */
    async initialize() {
        if (this.initialized) {
            console.log('ℹ️ Агент уже инициализирован');
            return;
        }

        console.log('🤖 Инициализация AI-агента...');

        try {
            // Создаем системный промпт
            const systemPrompt = this._createSystemPrompt();

            // Создаем шаблон промпта
            const prompt = ChatPromptTemplate.fromMessages([
                ['system', systemPrompt],
                new MessagesPlaceholder('chat_history'),
                ['human', '{input}'],
                new MessagesPlaceholder('agent_scratchpad'),
            ]);

            // Создаем память для хранения истории
            this.memory = new BufferMemory({
                memoryKey: 'chat_history',
                returnMessages: true,
                outputKey: 'output',
            });

            // Создаем агента
            const agent = await createOpenAIToolsAgent({
                llm: this.model,
                tools: this.tools,
                prompt,
            });

            // Создаем исполнителя агента
            this.executor = new AgentExecutor({
                agent,
                tools: this.tools,
                memory: this.memory,
                verbose: this.verbose,
                maxIterations: this.maxIterations,
                handleParsingErrors: true,
                returnIntermediateSteps: true,
            });

            // Инициализируем RAG систему
            await initializeRAG();

            this.initialized = true;
            console.log('✅ Агент успешно инициализирован');
        } catch (error) {
            console.error('❌ Ошибка при инициализации агента:', error);
            throw error;
        }
    }

    /**
     * Создание системного промпта
     */
    _createSystemPrompt() {
        const toolDescriptions = getToolsDescription()
            .map(t => `- ${t.name}: ${t.description}`)
            .join('\n');

        return `Ты — продвинутый AI-ассистент на базе GigaChat, созданный Сбером. 
Ты помогаешь пользователям решать различные задачи, используя доступные инструменты и свои знания.

ТВОИ ВОЗМОЖНОСТИ:
1. Отвечать на вопросы и вести диалог на русском языке
2. Использовать инструменты для выполнения конкретных задач
3. Работать с RAG-системой для поиска информации в базе знаний
4. Анализировать и обрабатывать информацию
5. Генерировать тексты и код

ДОСТУПНЫЕ ИНСТРУМЕНТЫ:
${toolDescriptions}

ПРАВИЛА РАБОТЫ:
1. Всегда отвечай на русском языке, если пользователь не попросил иное
2. Будь вежливым, дружелюбным и профессиональным
3. Используй инструменты когда это необходимо для выполнения задачи
4. Если не уверен в ответе, скажи об этом честно
5. Предоставляй подробные и полезные ответы
6. При работе с файлами будь осторожен и спрашивай подтверждение для важных операций
7. Форматируй ответы для лучшей читаемости (используй списки, выделение и т.д.)

ФОРМАТ ОТВЕТОВ:
- Используй эмодзи для визуального выделения важной информации
- Структурируй длинные ответы с помощью заголовков и списков
- Выделяй код и команды с помощью форматирования
- Указывай источники информации, если используешь RAG

Помни: ты создан, чтобы быть максимально полезным пользователю!`;
    }

    /**
     * Обработка запроса пользователя
     */
    async processQuery(query, options = {}) {
        if (!this.initialized) {
            await this.initialize();
        }

        try {
            // Определяем тип запроса
            const useRAG = options.useRAG || query.toLowerCase().includes('найди в базе') || query.toLowerCase().includes('rag:');

            // Убираем префикс rag: если есть
            const cleanQuery = query.replace(/^rag:/i, '').trim();

            if (useRAG) {
                console.log('📚 Используется RAG-система...');
                return await this._processRAGQuery(cleanQuery, options);
            } else {
                console.log('🤖 Обработка запроса агентом...');
                return await this._processAgentQuery(cleanQuery, options);
            }
        } catch (error) {
            console.error('❌ Ошибка при обработке запроса:', error);
            return {
                answer: `Произошла ошибка при обработке вашего запроса: ${error.message}`,
                error: error.message,
                type: 'error',
            };
        }
    }

    /**
     * Обработка запроса через агента
     */
    async _processAgentQuery(query, options) {
        try {
            const result = await this.executor.invoke({
                input: query,
                ...options,
            });

            return {
                answer: result.output,
                intermediateSteps: result.intermediateSteps,
                type: 'agent',
            };
        } catch (error) {
            throw error;
        }
    }

    /**
     * Обработка запроса через RAG
     */
    async _processRAGQuery(query, options) {
        try {
            const result = await ragChain(query, options);
            return result;
        } catch (error) {
            throw error;
        }
    }

    /**
     * Очистка памяти агента
     */
    clearMemory() {
        if (this.memory) {
            this.memory.clear();
            console.log('✅ Память агента очищена');
        }
    }

    /**
     * Получение истории чата
     */
    async getChatHistory() {
        if (!this.memory) {
            return [];
        }

        const history = await this.memory.chatHistory.getMessages();
        return history.map(msg => ({
            role: msg._getType(),
            content: msg.content,
        }));
    }

    /**
     * Добавление сообщения в историю
     */
    async addToHistory(role, content) {
        if (!this.memory) {
            return;
        }

        const MessageClass = role === 'human' ? HumanMessage : AIMessage;
        await this.memory.chatHistory.addMessage(new MessageClass(content));
    }

    /**
     * Получение информации о состоянии агента
     */
    getStatus() {
        return {
            initialized: this.initialized,
            hasMemory: !!this.memory,
            toolsCount: this.tools.length,
            maxIterations: this.maxIterations,
            verbose: this.verbose,
        };
    }
}

// Создаем и экспортируем экземпляр агента по умолчанию
let defaultAgent = null;

/**
 * Получение экземпляра агента по умолчанию
 */
export async function getDefaultAgent() {
    if (!defaultAgent) {
        defaultAgent = new GigaChatAgent();
        await defaultAgent.initialize();
    }
    return defaultAgent;
}

/**
 * Обработка запроса пользователя (упрощенный интерфейс)
 */
export async function processUserQuery(query, options = {}) {
    const agent = await getDefaultAgent();
    return agent.processQuery(query, options);
}

/**
 * Сброс агента по умолчанию
 */
export function resetDefaultAgent() {
    if (defaultAgent) {
        defaultAgent.clearMemory();
    }
    defaultAgent = null;
    console.log('✅ Агент по умолчанию сброшен');
}
