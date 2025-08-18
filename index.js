#!/usr/bin/env node
// Точка входа приложения - интерактивный AI-агент GigaChat
import readline from 'readline';
import { GigaChatAgent, processUserQuery } from './src/agent/index.js';
import { validateConfig, config } from './src/utils/config.js';
import { addFileToVectorStore, addDocumentsToVectorStore } from './src/rag/index.js';
import { Document } from 'langchain/document';
import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';

// Получаем путь к текущему файлу
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Цвета для консоли
const colors = {
    reset: '\x1b[0m',
    bright: '\x1b[1m',
    red: '\x1b[31m',
    green: '\x1b[32m',
    yellow: '\x1b[33m',
    blue: '\x1b[34m',
    magenta: '\x1b[35m',
    cyan: '\x1b[36m',
};

// Интерфейс командной строки
const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
    prompt: `${colors.cyan}👤 Вы: ${colors.reset}`,
});

/**
 * Функция для вывода приветствия
 */
function printWelcome() {
    console.clear();
    console.log(colors.bright + colors.blue);
    console.log('╔════════════════════════════════════════════════════════════╗');
    console.log('║                                                            ║');
    console.log('║             🤖 GigaChat AI Agent v2.0 🤖                  ║');
    console.log('║                                                            ║');
    console.log('║         Интеллектуальный ассистент на базе Сбера          ║');
    console.log('║                                                            ║');
    console.log('╚════════════════════════════════════════════════════════════╝');
    console.log(colors.reset);
    console.log(`${colors.green}✅ Агент инициализирован и готов к работе!${colors.reset}\n`);
}

/**
 * Функция для вывода справки
 */
function printHelp() {
    console.log(`\n${colors.yellow}📖 Доступные команды:${colors.reset}`);
    console.log('────────────────────────────────────────────');
    console.log(`${colors.cyan}/help${colors.reset}         - Показать эту справку`);
    console.log(`${colors.cyan}/rag <текст>${colors.reset}  - Использовать RAG для поиска в базе знаний`);
    console.log(`${colors.cyan}/add <файл>${colors.reset}   - Добавить файл в базу знаний RAG`);
    console.log(`${colors.cyan}/clear${colors.reset}        - Очистить историю чата`);
    console.log(`${colors.cyan}/status${colors.reset}       - Показать статус агента`);
    console.log(`${colors.cyan}/exit${colors.reset}         - Выйти из программы`);
    console.log('────────────────────────────────────────────');
    console.log(`\n${colors.green}💡 Совет:${colors.reset} Просто введите вопрос для общения с агентом`);
    console.log(`${colors.green}💡 Совет:${colors.reset} Агент может использовать различные инструменты автоматически\n`);
}

/**
 * Обработка команд
 */
async function handleCommand(input, agent) {
    const [command, ...args] = input.trim().split(' ');
    const arg = args.join(' ');

    switch (command.toLowerCase()) {
        case '/help':
        case '/h':
        case '/?':
            printHelp();
            return true;

        case '/rag':
            if (!arg) {
                console.log(`${colors.red}❌ Укажите текст запроса после /rag${colors.reset}`);
                return true;
            }
            console.log(`\n${colors.magenta}📚 Поиск в базе знаний...${colors.reset}\n`);
            const ragResult = await agent.processQuery(arg, { useRAG: true });
            printResponse(ragResult);
            return true;

        case '/add':
            if (!arg) {
                console.log(`${colors.red}❌ Укажите путь к файлу после /add${colors.reset}`);
                return true;
            }
            await addFileToKnowledgeBase(arg);
            return true;

        case '/clear':
            agent.clearMemory();
            console.clear();
            printWelcome();
            console.log(`${colors.green}✅ История чата очищена${colors.reset}\n`);
            return true;

        case '/status':
            const status = agent.getStatus();
            console.log(`\n${colors.yellow}📊 Статус агента:${colors.reset}`);
            console.log(`  • Инициализирован: ${status.initialized ? '✅' : '❌'}`);
            console.log(`  • Память активна: ${status.hasMemory ? '✅' : '❌'}`);
            console.log(`  • Количество инструментов: ${status.toolsCount}`);
            console.log(`  • Макс. итераций: ${status.maxIterations}`);
            console.log(`  • Подробный вывод: ${status.verbose ? '✅' : '❌'}\n`);
            return true;

        case '/exit':
        case '/quit':
        case '/q':
            return false;

        default:
            if (input.startsWith('/')) {
                console.log(`${colors.red}❌ Неизвестная команда: ${command}${colors.reset}`);
                console.log(`Введите ${colors.cyan}/help${colors.reset} для справки\n`);
                return true;
            }
            return null; // Не команда
    }
}

/**
 * Добавление файла в базу знаний
 */
async function addFileToKnowledgeBase(filePath) {
    try {
        const absolutePath = path.isAbsolute(filePath)
            ? filePath
            : path.resolve(process.cwd(), filePath);

        const content = await fs.readFile(absolutePath, 'utf-8');
        const fileName = path.basename(filePath);

        console.log(`${colors.yellow}📄 Добавление файла ${fileName} в базу знаний...${colors.reset}`);

        const ids = await addFileToVectorStore({
            fileId: `file_${Date.now()}`,
            originalName: fileName,
            content: content,
        });

        console.log(`${colors.green}✅ Файл успешно добавлен! Создано ${ids.length} фрагментов${colors.reset}\n`);
    } catch (error) {
        console.log(`${colors.red}❌ Ошибка при добавлении файла: ${error.message}${colors.reset}\n`);
    }
}

/**
 * Вывод ответа агента
 */
function printResponse(result) {
    if (result.type === 'error') {
        console.log(`${colors.red}❌ Ошибка: ${result.answer}${colors.reset}\n`);
        return;
    }

    console.log(`${colors.green}🤖 Ответ:${colors.reset}`);
    console.log(result.answer);

    // Показываем источники для RAG
    if (result.sources && result.sources.length > 0) {
        console.log(`\n${colors.yellow}📖 Источники:${colors.reset}`);
        result.sources.forEach((source, index) => {
            const preview = source.text.substring(0, 100).replace(/\n/g, ' ');
            console.log(`  ${index + 1}. ${preview}...`);
            if (source.metadata?.originalName) {
                console.log(`     ${colors.cyan}Файл: ${source.metadata.originalName}${colors.reset}`);
            }
        });
    }

    console.log(''); // Пустая строка для отступа
}

/**
 * Основная функция
 */
async function main() {
    try {
        // Валидация конфигурации
        validateConfig();

        // Создаем агента
        console.log(`${colors.yellow}⏳ Инициализация AI-агента...${colors.reset}`);
        const agent = new GigaChatAgent({ verbose: false });
        await agent.initialize();

        // Добавляем начальные документы в базу знаний
        const initialDocs = [
            new Document({
                pageContent: 'GigaChat — это российская языковая модель от Сбера, способная генерировать тексты, отвечать на вопросы, писать код и выполнять множество других задач на русском языке.',
                metadata: { source: 'initial_knowledge', topic: 'gigachat' }
            }),
            new Document({
                pageContent: 'Этот AI-агент может использовать различные инструменты: поиск в интернете, работа с файлами, математические вычисления, генерация текста и многое другое.',
                metadata: { source: 'initial_knowledge', topic: 'agent_capabilities' }
            }),
        ];
        await addDocumentsToVectorStore(initialDocs);

        // Выводим приветствие
        printWelcome();
        printHelp();

        // Основной цикл
        rl.on('line', async (input) => {
            const trimmedInput = input.trim();

            if (!trimmedInput) {
                rl.prompt();
                return;
            }

            // Обработка команд
            const commandResult = await handleCommand(trimmedInput, agent);

            if (commandResult === false) {
                // Выход из программы
                console.log(`\n${colors.magenta}👋 До свидания! Спасибо за использование GigaChat Agent!${colors.reset}\n`);
                process.exit(0);
            } else if (commandResult === true) {
                // Команда обработана
                rl.prompt();
                return;
            }

            // Обычный запрос к агенту
            console.log(`\n${colors.yellow}🤖 Обработка запроса...${colors.reset}\n`);

            try {
                const result = await agent.processQuery(trimmedInput);
                printResponse(result);
            } catch (error) {
                console.error(`${colors.red}❌ Ошибка: ${error.message}${colors.reset}\n`);
            }

            rl.prompt();
        });

        rl.on('close', () => {
            console.log(`\n${colors.magenta}👋 До свидания!${colors.reset}\n`);
            process.exit(0);
        });

        // Начинаем интерактивный режим
        rl.prompt();

    } catch (error) {
        console.error(`${colors.red}❌ Критическая ошибка: ${error.message}${colors.reset}`);

        if (error.message.includes('GIGACHAT_API_KEY')) {
            console.log(`\n${colors.yellow}📝 Инструкция по настройке:${colors.reset}`);
            console.log('1. Создайте файл .env в корне проекта');
            console.log('2. Добавьте в него строку: GIGACHAT_API_KEY=ваш_ключ_api');
            console.log('3. Получить ключ можно на: https://developers.sber.ru/');
        }

        process.exit(1);
    }
}

// Запуск приложения
if (import.meta.url === `file://${process.argv[1]}`) {
    main().catch(console.error);
}

export { GigaChatAgent, processUserQuery };