// Интеграция GigaChat с LangChain
import { BaseChatModel } from '@langchain/core/language_models/chat_models';
import { AIMessage, HumanMessage, SystemMessage } from '@langchain/core/messages';
import { gigaChatClient } from './gigachat.js';
import { config } from './config.js';

/**
 * Кастомная модель GigaChat для LangChain
 */
export class GigaChatLangChainModel extends BaseChatModel {
    constructor(fields = {}) {
        super(fields);
        this.model = fields.model || config.gigachat.model;
        this.temperature = fields.temperature || config.gigachat.temperature;
        this.maxTokens = fields.maxTokens || config.gigachat.maxTokens;
        this.client = fields.client || gigaChatClient;
        this.verbose = fields.verbose || config.app.verbose;
    }

    _llmType() {
        return 'gigachat';
    }

    /**
     * Преобразование сообщений LangChain в формат GigaChat
     */
    _formatMessages(messages) {
        return messages.map(msg => {
            const type = msg._getType();

            if (type === 'human') {
                return { role: 'user', content: msg.content };
            } else if (type === 'ai' || type === 'assistant') {
                return { role: 'assistant', content: msg.content };
            } else if (type === 'system') {
                return { role: 'system', content: msg.content };
            } else if (type === 'function') {
                return { role: 'function', content: msg.content, name: msg.name };
            }

            // По умолчанию считаем сообщение от пользователя
            return { role: 'user', content: msg.content };
        });
    }

    /**
     * Основной метод генерации ответа
     */
    async _generate(messages, options, runManager) {
        try {
            // Преобразуем сообщения
            const gigachatMessages = this._formatMessages(messages);

            if (this.verbose) {
                console.log('📤 Отправка в GigaChat:', JSON.stringify(gigachatMessages, null, 2));
            }

            // Вызываем GigaChat API
            const response = await this.client.chat({
                messages: gigachatMessages,
                temperature: options?.temperature || this.temperature,
                max_tokens: options?.maxTokens || this.maxTokens,
                stream: false,
                ...options,
            });

            const text = response.choices[0].message.content;

            if (this.verbose) {
                console.log('📥 Ответ от GigaChat:', text);
            }

            return {
                generations: [{
                    text,
                    message: new AIMessage(text),
                    generationInfo: {
                        model: this.model,
                        temperature: this.temperature,
                        finish_reason: response.choices[0].finish_reason,
                    }
                }],
                llmOutput: {
                    tokenUsage: {
                        completionTokens: response.usage?.completion_tokens,
                        promptTokens: response.usage?.prompt_tokens,
                        totalTokens: response.usage?.total_tokens,
                    },
                },
            };
        } catch (error) {
            console.error('❌ Ошибка при вызове GigaChat:', error);

            // Обработка специфичных ошибок
            if (error.response?.status === 401) {
                throw new Error('Неверный API ключ GigaChat. Проверьте GIGACHAT_API_KEY в .env файле.');
            } else if (error.response?.status === 429) {
                throw new Error('Превышен лимит запросов к GigaChat. Попробуйте позже.');
            } else if (error.code === 'ECONNREFUSED') {
                throw new Error('Не удалось подключиться к GigaChat API. Проверьте интернет-соединение.');
            }

            throw error;
        }
    }

    /**
     * Метод для обработки вывода LLM
     */
    async _combineLLMOutput() {
        return {};
    }

    /**
     * Получение идентифицирующих параметров модели
     */
    _identifyingParams() {
        return {
            model: this.model,
            temperature: this.temperature,
            maxTokens: this.maxTokens,
        };
    }

    /**
     * Статический метод для получения имени модели
     */
    static lc_name() {
        return 'GigaChatLangChain';
    }

    /**
     * Сериализация модели
     */
    get lc_secrets() {
        return {
            apiKey: 'GIGACHAT_API_KEY',
        };
    }

    /**
     * Псевдонимы для параметров
     */
    get lc_aliases() {
        return {
            apiKey: 'gigachat_api_key',
        };
    }
}

// Создаем и экспортируем экземпляр модели
export const gigaChatModel = new GigaChatLangChainModel({
    verbose: config.app.verbose,
});
