import { ChatOllama } from "@langchain/ollama";

export const llm = new ChatOllama({
    model: "qwen2.5:3b",
    temperature: 0.3
});