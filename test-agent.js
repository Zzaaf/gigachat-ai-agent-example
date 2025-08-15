import { initializeAgent, processUserQuery } from './agent.js';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

// Настройка переменных окружения
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.join(__dirname, '../../.env') });

async function testAgent() {
    console.log('🧪 Тестирование AI-агента...\n');

    try {
        // Инициализируем агента
        await initializeAgent();

        // Тестовые запросы
        const testQueries = [
            { query: 'Какое сейчас время?', useRAG: false },
            { query: 'Вычисли 25 * 4', useRAG: false },
            { query: 'Что такое GigaChat?', useRAG: true },
            { query: 'Что такое LangChain?', useRAG: true },
        ];

        for (const test of testQueries) {
            console.log(`\n🔍 Тест: "${test.query}" (${test.useRAG ? 'RAG' : 'Agent'})`);
            console.log('─'.repeat(50));

            const result = await processUserQuery(test.query, test.useRAG);

            console.log('🤖 Ответ:');
            console.log(result.answer);

            if (result.sources && result.sources.length > 0) {
                console.log('\n📖 Источники:');
                result.sources.forEach((source, index) => {
                    console.log(`${index + 1}. ${source.pageContent.substring(0, 100)}...`);
                });
            }

            console.log('\n' + '─'.repeat(50));
        }

        console.log('\n✅ Тестирование завершено!');

    } catch (error) {
        console.error('❌ Ошибка при тестировании:', error.message);
        console.log('\nПроверьте настройки в файле .env');
    }
}

// Запускаем тест
testAgent().catch(console.error);
