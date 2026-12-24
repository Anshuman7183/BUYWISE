import ollama from "ollama";

export async function ChatAgent(
  message: string
) {

  const response =
    await ollama.chat({
      model: "llama3",
      messages: [
        {
          role: "user",
          content: message,
        },
      ],
    });

  return response.message.content;
}