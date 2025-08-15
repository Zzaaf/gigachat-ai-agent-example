import { MemoryVectorStore } from '@langchain/community/vectorstores/memory';
import { OpenAIEmbeddings } from '@langchain/openai';
import { RecursiveCharacterTextSplitter } from '@langchain/text';
import { RetrievalQAChain } from '@langchain/chains';

// Создаем эмбеддинги (используем OpenAI для совместимости)
const embeddings = new OpenAIEmbeddings({
    openAIApiKey: process.env.OPENAI_API_KEY,
    modelName: 'text-embedding-ada-002',
});

// Создаем векторное хранилище в памяти
export const vectorStore = new MemoryVectorStore(embeddings);

// Функция для добавления документов в векторное хранилище
export async function addDocumentsToVectorStore(documents) {
    const textSplitter = new RecursiveCharacterTextSplitter({
        chunkSize: 1000,
        chunkOverlap: 200,
    });

    const splitDocs = await textSplitter.splitDocuments(documents);
    await vectorStore.addDocuments(splitDocs);

    console.log(`Добавлено ${splitDocs.length} документов в векторное хранилище`);
}

// Создаем ретривер
export const retriever = vectorStore.asRetriever({
    k: 3, // Количество документов для извлечения
});

// Создаем RAG-цепочку
export function createRAGChain(llm) {
    return RetrievalQAChain.fromLLM(
        llm,
        retriever,
        {
            returnSourceDocuments: true,
            verbose: true,
        }
    );
}

// Функция для поиска в векторном хранилище
export async function searchInVectorStore(query, k = 3) {
    const results = await vectorStore.similaritySearch(query, k);
    return results;
}
