import { DynamicStructuredTool } from '@langchain/core/tools';
import { z } from 'zod';

// Инструмент для поиска информации в интернете
export const webSearchTool = new DynamicStructuredTool({
    name: 'web_search',
    description: 'Поиск актуальной информации в интернете',
    schema: z.object({
        query: z.string().describe('Поисковый запрос'),
    }),
    func: async ({ query }) => {
        // Здесь можно интегрировать реальный поисковик
        // Пока возвращаем заглушку
        return `Результаты поиска для "${query}": Информация найдена, но требует дополнительной обработки.`;
    },
});

// Инструмент для работы с файлами
export const fileReadTool = new DynamicStructuredTool({
    name: 'read_file',
    description: 'Чтение содержимого файла',
    schema: z.object({
        filePath: z.string().describe('Путь к файлу'),
    }),
    func: async ({ filePath }) => {
        try {
            const fs = await import('fs/promises');
            const content = await fs.readFile(filePath, 'utf-8');
            return `Содержимое файла ${filePath}:\n${content}`;
        } catch (error) {
            return `Ошибка при чтении файла ${filePath}: ${error.message}`;
        }
    },
});

// Инструмент для математических вычислений
export const calculatorTool = new DynamicStructuredTool({
    name: 'calculator',
    description: 'Выполнение математических вычислений',
    schema: z.object({
        expression: z.string().describe('Математическое выражение для вычисления'),
    }),
    func: async ({ expression }) => {
        try {
            // Безопасное вычисление математических выражений
            const sanitizedExpression = expression.replace(/[^0-9+\-*/().\s]/g, '');
            const result = eval(sanitizedExpression);
            return `Результат вычисления ${expression} = ${result}`;
        } catch (error) {
            return `Ошибка при вычислении ${expression}: ${error.message}`;
        }
    },
});

// Инструмент для получения текущего времени
export const timeTool = new DynamicStructuredTool({
    name: 'get_time',
    description: 'Получение текущего времени и даты',
    schema: z.object({
        format: z.string().optional().describe('Формат времени (например, "full", "date", "time")'),
    }),
    func: async ({ format = 'full' }) => {
        const now = new Date();
        switch (format) {
            case 'date':
                return `Текущая дата: ${now.toLocaleDateString('ru-RU')}`;
            case 'time':
                return `Текущее время: ${now.toLocaleTimeString('ru-RU')}`;
            default:
                return `Текущее время: ${now.toLocaleString('ru-RU')}`;
        }
    },
});

export const tools = [webSearchTool, fileReadTool, calculatorTool, timeTool];
