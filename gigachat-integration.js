import { ChatGigaChat } from '@langchain/community/chat_models/gigachat';
import { gigaChatClient, httpsAgent } from './example.js';

// Создаем чат-модель GigaChat для LangChain
export const gigaChatModel = new ChatGigaChat({
    client: gigaChatClient,
    model: 'GigaChat',
    temperature: 0.7,
    maxTokens: 4000,
});
