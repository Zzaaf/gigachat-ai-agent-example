// Инструменты для AI-агента
import { DynamicStructuredTool } from '@langchain/core/tools';
import { z } from 'zod';
import fs from 'fs/promises';
import path from 'path';
import { exec } from 'child_process';
import { promisify } from 'util';
import { callGigaChat } from '../utils/gigachat.js';

const execAsync = promisify(exec);

/**
 * Инструмент для поиска информации в интернете
 * В реальном приложении здесь должна быть интеграция с поисковым API
 */
export const webSearchTool = new DynamicStructuredTool({
    name: 'web_search',
    description: 'Поиск актуальной информации в интернете. Используй для получения свежих данных, новостей или информации, которой может не быть в базе знаний.',
    schema: z.object({
        query: z.string().describe('Поисковый запрос на русском или английском языке'),
        limit: z.number().optional().default(5).describe('Количество результатов (по умолчанию 5)'),
    }),
    func: async ({ query, limit }) => {
        try {
            // Заглушка для демонстрации
            // В реальном приложении используйте API поисковиков (Google, Bing, DuckDuckGo и т.д.)
            return `🔍 Поиск "${query}" (топ-${limit} результатов):
1. GigaChat от Сбера - мощная языковая модель для русскоязычных задач
2. Применение AI в бизнесе - автоматизация и оптимизация процессов
3. Новости искусственного интеллекта - последние достижения в области ML
4. LangChain фреймворк - инструменты для создания AI-приложений
5. RAG системы - улучшение качества ответов через контекстный поиск

Примечание: Для реального поиска требуется интеграция с поисковым API.`;
        } catch (error) {
            return `Ошибка при поиске: ${error.message}`;
        }
    },
});

/**
 * Инструмент для чтения файлов
 */
export const fileReadTool = new DynamicStructuredTool({
    name: 'read_file',
    description: 'Чтение содержимого файла. Используй для получения информации из локальных файлов.',
    schema: z.object({
        filePath: z.string().describe('Путь к файлу (относительный или абсолютный)'),
        encoding: z.string().optional().default('utf-8').describe('Кодировка файла'),
    }),
    func: async ({ filePath, encoding }) => {
        try {
            const absolutePath = path.isAbsolute(filePath)
                ? filePath
                : path.resolve(process.cwd(), filePath);

            const content = await fs.readFile(absolutePath, encoding);
            const stats = await fs.stat(absolutePath);

            return `📄 Файл: ${filePath}
Размер: ${stats.size} байт
Последнее изменение: ${stats.mtime.toLocaleString('ru-RU')}

Содержимое:
${content}`;
        } catch (error) {
            if (error.code === 'ENOENT') {
                return `❌ Файл не найден: ${filePath}`;
            }
            return `❌ Ошибка при чтении файла: ${error.message}`;
        }
    },
});

/**
 * Инструмент для записи в файл
 */
export const fileWriteTool = new DynamicStructuredTool({
    name: 'write_file',
    description: 'Запись содержимого в файл. Создает новый файл или перезаписывает существующий.',
    schema: z.object({
        filePath: z.string().describe('Путь к файлу'),
        content: z.string().describe('Содержимое для записи'),
        encoding: z.string().optional().default('utf-8').describe('Кодировка файла'),
    }),
    func: async ({ filePath, content, encoding }) => {
        try {
            const absolutePath = path.isAbsolute(filePath)
                ? filePath
                : path.resolve(process.cwd(), filePath);

            // Создаем директорию, если её нет
            const dir = path.dirname(absolutePath);
            await fs.mkdir(dir, { recursive: true });

            await fs.writeFile(absolutePath, content, encoding);

            const stats = await fs.stat(absolutePath);
            return `✅ Файл успешно записан: ${filePath}
Размер: ${stats.size} байт
Путь: ${absolutePath}`;
        } catch (error) {
            return `❌ Ошибка при записи файла: ${error.message}`;
        }
    },
});

/**
 * Инструмент для математических вычислений
 */
export const calculatorTool = new DynamicStructuredTool({
    name: 'calculator',
    description: 'Выполнение математических вычислений. Поддерживает базовые операции и математические функции.',
    schema: z.object({
        expression: z.string().describe('Математическое выражение для вычисления (например: "2 + 2 * 3" или "Math.sqrt(16)")'),
    }),
    func: async ({ expression }) => {
        try {
            // Безопасное вычисление с ограниченным контекстом
            const mathContext = {
                Math,
                PI: Math.PI,
                E: Math.E,
                abs: Math.abs,
                sqrt: Math.sqrt,
                pow: Math.pow,
                sin: Math.sin,
                cos: Math.cos,
                tan: Math.tan,
                log: Math.log,
                exp: Math.exp,
                floor: Math.floor,
                ceil: Math.ceil,
                round: Math.round,
                min: Math.min,
                max: Math.max,
            };

            // Создаем безопасную функцию для вычисления
            const func = new Function(...Object.keys(mathContext), `return ${expression}`);
            const result = func(...Object.values(mathContext));

            return `🧮 Вычисление: ${expression} = ${result}`;
        } catch (error) {
            return `❌ Ошибка при вычислении "${expression}": ${error.message}`;
        }
    },
});

/**
 * Инструмент для получения текущего времени и даты
 */
export const timeTool = new DynamicStructuredTool({
    name: 'get_time',
    description: 'Получение текущего времени и даты в различных форматах и временных зонах.',
    schema: z.object({
        format: z.enum(['full', 'date', 'time', 'iso', 'unix']).optional().default('full')
            .describe('Формат вывода времени'),
        timezone: z.string().optional().default('Europe/Moscow')
            .describe('Временная зона (например: "Europe/Moscow", "UTC", "America/New_York")'),
    }),
    func: async ({ format, timezone }) => {
        try {
            const now = new Date();
            const options = {
                timeZone: timezone,
                year: 'numeric',
                month: 'long',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
                second: '2-digit',
                weekday: 'long',
            };

            let result = '';

            switch (format) {
                case 'date':
                    result = now.toLocaleDateString('ru-RU', {
                        timeZone: timezone,
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric',
                        weekday: 'long',
                    });
                    break;
                case 'time':
                    result = now.toLocaleTimeString('ru-RU', {
                        timeZone: timezone,
                        hour: '2-digit',
                        minute: '2-digit',
                        second: '2-digit',
                    });
                    break;
                case 'iso':
                    result = now.toISOString();
                    break;
                case 'unix':
                    result = Math.floor(now.getTime() / 1000).toString();
                    break;
                default:
                    result = now.toLocaleString('ru-RU', options);
            }

            return `🕐 Текущее время (${timezone}): ${result}`;
        } catch (error) {
            return `❌ Ошибка при получении времени: ${error.message}`;
        }
    },
});

/**
 * Инструмент для выполнения системных команд
 */
export const systemCommandTool = new DynamicStructuredTool({
    name: 'system_command',
    description: 'Выполнение системных команд в терминале. Используй осторожно!',
    schema: z.object({
        command: z.string().describe('Команда для выполнения'),
        cwd: z.string().optional().describe('Рабочая директория для выполнения команды'),
    }),
    func: async ({ command, cwd }) => {
        try {
            // Список разрешенных безопасных команд
            const safeCommands = ['ls', 'dir', 'pwd', 'echo', 'date', 'whoami', 'hostname'];
            const firstWord = command.split(' ')[0].toLowerCase();

            if (!safeCommands.includes(firstWord)) {
                return `⚠️ Команда "${firstWord}" не входит в список безопасных команд. Разрешены: ${safeCommands.join(', ')}`;
            }

            const options = cwd ? { cwd } : {};
            const { stdout, stderr } = await execAsync(command, options);

            let result = `💻 Выполнена команда: ${command}\n`;
            if (stdout) result += `Вывод:\n${stdout}`;
            if (stderr) result += `Ошибки:\n${stderr}`;

            return result;
        } catch (error) {
            return `❌ Ошибка при выполнении команды: ${error.message}`;
        }
    },
});

/**
 * Инструмент для работы с JSON
 */
export const jsonTool = new DynamicStructuredTool({
    name: 'json_tool',
    description: 'Парсинг, форматирование и валидация JSON данных.',
    schema: z.object({
        action: z.enum(['parse', 'stringify', 'validate']).describe('Действие с JSON'),
        data: z.string().describe('JSON строка или объект в виде строки'),
        pretty: z.boolean().optional().default(true).describe('Красивое форматирование'),
    }),
    func: async ({ action, data, pretty }) => {
        try {
            let result = '';

            switch (action) {
                case 'parse':
                    const parsed = JSON.parse(data);
                    result = `✅ JSON успешно распарсен:\n${JSON.stringify(parsed, null, pretty ? 2 : 0)}`;
                    break;

                case 'stringify':
                    // Пытаемся сначала распарсить, если это строка
                    let obj;
                    try {
                        obj = JSON.parse(data);
                    } catch {
                        // Если не удалось распарсить, считаем что это уже объект
                        obj = eval(`(${data})`);
                    }
                    result = `✅ Объект преобразован в JSON:\n${JSON.stringify(obj, null, pretty ? 2 : 0)}`;
                    break;

                case 'validate':
                    try {
                        JSON.parse(data);
                        result = '✅ JSON валиден';
                    } catch (e) {
                        result = `❌ JSON не валиден: ${e.message}`;
                    }
                    break;
            }

            return result;
        } catch (error) {
            return `❌ Ошибка при работе с JSON: ${error.message}`;
        }
    },
});

/**
 * Инструмент для генерации текста с помощью GigaChat
 */
export const textGenerationTool = new DynamicStructuredTool({
    name: 'generate_text',
    description: 'Генерация текста с помощью GigaChat для специфических задач (стихи, рассказы, код и т.д.)',
    schema: z.object({
        prompt: z.string().describe('Промпт для генерации'),
        style: z.string().optional().describe('Стиль или формат генерации'),
        maxLength: z.number().optional().default(500).describe('Максимальная длина ответа в токенах'),
    }),
    func: async ({ prompt, style, maxLength }) => {
        try {
            const systemPrompt = style
                ? `Сгенерируй текст в стиле: ${style}. Будь креативным и оригинальным.`
                : 'Сгенерируй качественный текст по запросу пользователя.';

            const messages = [
                { role: 'system', content: systemPrompt },
                { role: 'user', content: prompt }
            ];

            const result = await callGigaChat(messages, { maxTokens: maxLength });

            return `📝 Сгенерированный текст:\n${result}`;
        } catch (error) {
            return `❌ Ошибка при генерации текста: ${error.message}`;
        }
    },
});

// Экспортируем все инструменты
export const tools = [
    webSearchTool,
    fileReadTool,
    fileWriteTool,
    calculatorTool,
    timeTool,
    systemCommandTool,
    jsonTool,
    textGenerationTool,
];

// Функция для получения описаний всех инструментов
export function getToolsDescription() {
    return tools.map(tool => ({
        name: tool.name,
        description: tool.description,
    }));
}

// Функция для поиска инструмента по имени
export function getToolByName(name) {
    return tools.find(tool => tool.name === name);
}
