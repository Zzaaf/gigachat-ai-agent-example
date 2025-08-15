import { gigaChatModel } from './gigachat-integration.js';
import { tools } from './tools.js';
import { vectorStore, addDocumentsToVectorStore, searchInVectorStore } from './rag-chain.js';
import { Document } from '@langchain/core/documents';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

// Настройка переменных окружения
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.join(__dirname, '../../.env') });

// Пример использования GigaChat модели
async function testGigaChatModel() {
    console.log('🤖 Тестирование GigaChat модели...\n');

    try {
        const response = await gigaChatModel.invoke('Привет! Как дела?');
        console.log('Ответ GigaChat:', response.content);
    } catch (error) {
        console.error('Ошибка GigaChat:', error.message);
    }
}

// Пример использования инструментов
async function testTools() {
    console.log('\n🛠️ Тестирование инструментов...\n');

    for (const tool of tools) {
        console.log(`Тестируем инструмент: ${tool.name}`);
        try {
            let result;
            switch (tool.name) {
                case 'get_time':
                    result = await tool.func({ format: 'full' });
                    break;
                case 'calculator':
                    result = await tool.func({ expression: '10 + 5' });
                    break;
                case 'web_search':
                    result = await tool.func({ query: 'GigaChat' });
                    break;
                case 'read_file':
                    result = await tool.func({ filePath: './package.json' });
                    break;
            }
            console.log(`Результат: ${result}`);
        } catch (error) {
            console.error(`Ошибка в инструменте ${tool.name}:`, error.message);
        }
        console.log('─'.repeat(30));
    }
}

// Пример использования RAG-цепочки
async function testRAGChain() {
    console.log('\n📚 Тестирование RAG-цепочки...\n');

    try {
        // Добавляем документы в векторное хранилище
        const documents = [
            new Document({
                pageContent: "Искусственный интеллект (ИИ) — это технология, которая позволяет компьютерам выполнять задачи, требующие человеческого интеллекта.",
                metadata: { source: "ai_definition" }
            }),
            new Document({
                pageContent: "Машинное обучение — это подраздел ИИ, который фокусируется на создании систем, способных учиться на данных.",
                metadata: { source: "ml_definition" }
            }),
            new Document({
                pageContent: "Глубокое обучение использует нейронные сети с множественными слоями для обработки сложных данных.",
                metadata: { source: "dl_definition" }
            }),
        ];

        await addDocumentsToVectorStore(documents);

        // Тестируем поиск
        const searchResults = await searchInVectorStore('Что такое искусственный интеллект?');
        console.log('Результаты поиска:');
        searchResults.forEach((doc, index) => {
            console.log(`${index + 1}. ${doc.pageContent}`);
        });

    } catch (error) {
        console.error('Ошибка RAG:', error.message);
    }
}

// Основная функция
async function main() {
    console.log('🚀 Примеры использования компонентов AI-агента\n');

    await testGigaChatModel();
    await testTools();
    await testRAGChain();

    console.log('\n✅ Все примеры выполнены!');
}

// Запускаем примеры
if (import.meta.url === `file://${process.argv[1]}`) {
    main().catch(console.error);
}
