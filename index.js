import readline from 'readline';
import { initializeAgent, processUserQuery } from './agent.js';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

// Настройка переменных окружения
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.join(__dirname, '../../.env') });

// Создаем интерфейс для чтения ввода
const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
});

// Функция для получения ввода от пользователя
function askQuestion(question) {
    return new Promise((resolve) => {
        rl.question(question, resolve);
    });
}

// Основная функция приложения
async function main() {
    console.log('🤖 Инициализация AI-агента GigaChat...\n');

    try {
        // Инициализируем агента
        await initializeAgent();

        console.log('✅ Агент готов к работе!\n');
        console.log('Доступные команды:');
        console.log('- Просто введите вопрос для использования агента с инструментами');
        console.log('- Введите "rag:" перед вопросом для использования RAG-цепочки');
        console.log('- Введите "exit" для выхода\n');

        // Основной цикл взаимодействия
        while (true) {
            const userInput = await askQuestion('👤 Вы: ');

            if (userInput.toLowerCase() === 'exit') {
                console.log('👋 До свидания!');
                break;
            }

            if (userInput.trim() === '') {
                continue;
            }

            console.log('\n🤖 Агент думает...\n');

            // Определяем тип запроса
            const useRAG = userInput.startsWith('rag:');
            const query = useRAG ? userInput.substring(4).trim() : userInput;

            if (useRAG) {
                console.log('📚 Используется RAG-цепочка...\n');
            }

            // Обрабатываем запрос
            const result = await processUserQuery(query, useRAG);

            console.log('🤖 Ответ:');
            console.log(result.answer);

            if (result.sources && result.sources.length > 0) {
                console.log('\n📖 Источники:');
                result.sources.forEach((source, index) => {
                    console.log(`${index + 1}. ${source.pageContent.substring(0, 100)}...`);
                });
            }

            console.log('\n' + '─'.repeat(50) + '\n');
        }

    } catch (error) {
        console.error('❌ Ошибка при инициализации агента:', error.message);
        console.log('\nПроверьте настройки в файле .env:');
        console.log('- GIGACHAT_API_KEY - ключ API для GigaChat');
        console.log('- OPENAI_API_KEY - ключ API для OpenAI (для эмбеддингов)');
        console.log('- LANGCHAIN_API_KEY - ключ API для LangSmith (опционально)');
    } finally {
        rl.close();
    }
}

// Запускаем приложение
if (import.meta.url === `file://${process.argv[1]}`) {
    main().catch(console.error);
}
