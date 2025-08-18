# 🤖 GigaChat AI Agent

Продвинутый интеллектуальный агент на базе языковой модели GigaChat от Сбера с поддержкой инструментов и RAG (Retrieval-Augmented Generation).

## ✨ Возможности

- 🧠 **Интеллектуальный агент** - автономная система принятия решений на базе GigaChat
- 🛠️ **Набор инструментов** - работа с файлами, вычисления, поиск информации и многое другое
- 📚 **RAG-система** - поиск в базе знаний с векторным хранилищем
- 💬 **Интерактивный интерфейс** - удобная командная строка с поддержкой команд
- 🔄 **Память контекста** - сохранение истории диалога
- 🎨 **Генерация контента** - создание текстов, кода и креативного контента
- 🚀 **Высокая производительность** - оптимизированная архитектура

## 📦 Установка

### Требования
- Node.js 18.0 или выше
- API ключ GigaChat от Сбера

### Шаги установки

1. **Клонируйте репозиторий:**
```bash
git clone <repository-url>
cd gigachat-ai-agent
```

2. **Установите зависимости:**
```bash
npm install
```

3. **Настройте переменные окружения:**
```bash
cp env.example .env
```

4. **Отредактируйте `.env` файл:**
```env
GIGACHAT_API_KEY=ваш_ключ_api_здесь
```

> 💡 Получить API ключ можно на [developers.sber.ru](https://developers.sber.ru/)

## 🚀 Использование

### Запуск агента
```bash
npm start
```

### Режим разработки (с авто-перезапуском)
```bash
npm run dev
```

## 📝 Команды

| Команда | Описание |
|---------|----------|
| `/help` | Показать справку по командам |
| `/rag <текст>` | Поиск информации в базе знаний |
| `/add <файл>` | Добавить файл в базу знаний |
| `/clear` | Очистить историю чата |
| `/status` | Показать статус агента |
| `/exit` | Выйти из программы |

### Примеры использования

**Обычный диалог:**
```
👤 Вы: Привет! Расскажи о себе
🤖 Ответ: Привет! Я - AI-агент на базе GigaChat от Сбера...
```

**Использование инструментов:**
```
👤 Вы: Вычисли квадратный корень из 144
🤖 Ответ: Вычисление: Math.sqrt(144) = 12
```

**Поиск в базе знаний:**
```
👤 Вы: /rag Что такое GigaChat?
🤖 Ответ: GigaChat — это российская языковая модель от Сбера...
```

**Добавление документов:**
```
👤 Вы: /add документ.txt
✅ Файл успешно добавлен! Создано 5 фрагментов
```

## 🛠️ Доступные инструменты

### 📁 Работа с файлами
- `read_file` - чтение содержимого файлов
- `write_file` - запись данных в файлы

### 🔍 Поиск и анализ
- `web_search` - поиск информации в интернете
- `json_tool` - работа с JSON данными

### 🧮 Вычисления
- `calculator` - математические вычисления
- `get_time` - получение текущего времени

### 💻 Система
- `system_command` - выполнение безопасных команд
- `generate_text` - генерация текста через GigaChat

## 🏗️ Архитектура

```
gigachat-ai-agent/
├── src/
│   ├── agent/         # Основная логика агента
│   │   └── index.js   
│   ├── tools/         # Инструменты агента
│   │   └── index.js   
│   ├── rag/           # RAG-система
│   │   └── index.js   
│   └── utils/         # Утилиты
│       ├── config.js       # Конфигурация
│       ├── gigachat.js     # Клиент GigaChat
│       └── gigachat-langchain.js  # Интеграция с LangChain
├── index.js           # Точка входа
├── package.json       # Зависимости
├── env.example        # Пример конфигурации
└── README.md          # Документация
```

## ⚙️ Конфигурация

### Основные параметры (.env файл)

| Параметр | Описание | По умолчанию |
|----------|----------|--------------|
| `GIGACHAT_API_KEY` | API ключ GigaChat | обязательный |
| `GIGACHAT_MODEL` | Модель (GigaChat/GigaChat-Plus/GigaChat-Pro) | GigaChat |
| `GIGACHAT_TEMPERATURE` | Температура генерации (0.0-1.0) | 0.7 |
| `GIGACHAT_MAX_TOKENS` | Максимум токенов в ответе | 4000 |
| `RAG_CHUNK_SIZE` | Размер фрагментов для RAG | 1200 |
| `RAG_RETRIEVAL_K` | Количество релевантных документов | 6 |
| `VERBOSE` | Подробный вывод для отладки | false |

## 🔧 API для разработчиков

### Использование агента программно

```javascript
import { GigaChatAgent } from './index.js';

// Создание агента
const agent = new GigaChatAgent({
    verbose: false,
    maxIterations: 5
});

// Инициализация
await agent.initialize();

// Обработка запроса
const result = await agent.processQuery('Твой вопрос здесь');
console.log(result.answer);
```

### Работа с RAG

```javascript
import { addDocumentsToVectorStore, retrieveRelevant } from './src/rag/index.js';
import { Document } from 'langchain/document';

// Добавление документов
const docs = [
    new Document({
        pageContent: 'Текст документа',
        metadata: { source: 'example.txt' }
    })
];
await addDocumentsToVectorStore(docs);

// Поиск
const results = await retrieveRelevant('запрос для поиска');
```

### Создание кастомных инструментов

```javascript
import { DynamicStructuredTool } from '@langchain/core/tools';
import { z } from 'zod';

const customTool = new DynamicStructuredTool({
    name: 'my_tool',
    description: 'Описание инструмента',
    schema: z.object({
        param: z.string().describe('Параметр')
    }),
    func: async ({ param }) => {
        // Логика инструмента
        return `Результат: ${param}`;
    }
});
```

## 📊 Производительность

- **Время инициализации:** ~2-3 секунды
- **Скорость ответа:** зависит от сложности запроса (1-10 сек)
- **Потребление памяти:** ~100-200 MB
- **Поддержка контекста:** до 8000 токенов

## 🔒 Безопасность

- ✅ Безопасное выполнение системных команд (whitelist)
- ✅ Валидация входных данных через Zod
- ✅ Изоляция математических вычислений
- ✅ Контроль доступа к файловой системе
- ✅ Защита от инъекций в промптах

## 🐛 Известные ограничения

1. **Векторное хранилище в памяти** - данные теряются при перезапуске
2. **Web Search** - требует интеграции с реальным поисковым API
3. **Системные команды** - ограничены безопасным списком

## 🤝 Вклад в проект

Мы приветствуем вклад в развитие проекта! 

1. Форкните репозиторий
2. Создайте ветку для фичи (`git checkout -b feature/AmazingFeature`)
3. Закоммитьте изменения (`git commit -m 'Add some AmazingFeature'`)
4. Запушьте в ветку (`git push origin feature/AmazingFeature`)
5. Откройте Pull Request

## 📄 Лицензия

Распространяется под лицензией ISC. См. файл `LICENSE` для подробностей.

## 🙏 Благодарности

- [Сбер](https://www.sberbank.ru/) за GigaChat API
- [LangChain](https://langchain.com/) за фреймворк
- Сообщество разработчиков за поддержку

## 📞 Контакты и поддержка

- 📧 Email: [ваш email]
- 💬 Telegram: [ваш telegram]
- 🐛 Issues: [GitHub Issues](https://github.com/yourusername/gigachat-ai-agent/issues)

---

**Сделано с ❤️ на базе GigaChat от Сбера**