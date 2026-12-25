import axios from "axios";

export async function askOllama(
  prompt: string
): Promise<string> {

  try {

    const response =
      await axios.post(
        "http://localhost:11434/api/generate",
        {
          model: "tinyllama",
          prompt,
          stream: false,
        }
      );

    return (
      response.data.response ||
      "AI recommendation unavailable."
    );

  } catch (error) {

    console.error(
      "Ollama Error:",
      error
    );

    return "AI recommendation unavailable.";

  }

}