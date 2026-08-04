import { useState } from "react";
import { SendHorizontal, Bot, User } from "lucide-react";
import API from "../services/api";

interface Message {
  role: "user" | "assistant";
  content: string;
}

function FloatingChat() {

  const [messages, setMessages] =
    useState<Message[]>([]);

  const [input, setInput] =
    useState("");

  const [loading, setLoading] =
    useState(false);

  const sendMessage = async () => {

    if (!input.trim() || loading) return;

    const userMessage = input;

    setInput("");

    setMessages((prev) => [
      ...prev,
      {
        role: "user",
        content: userMessage,
      },
    ]);

    setLoading(true);

    try {

      const response =
        await API.post(
          "/chat",
          {
            message: userMessage,
          }
        );

      setMessages((prev) => [

        ...prev,

        {
          role: "assistant",
          content:
            response.data.reply,
        },

      ]);

    }

    catch {

      setMessages((prev) => [

        ...prev,

        {
          role: "assistant",
          content:
            "Failed to connect to backend.",
        },

      ]);

    }

    finally {

      setLoading(false);

    }

  };

  return (

    <div
      className="
      bg-gray-900/70
      backdrop-blur-xl
      border
      border-gray-700
      rounded-3xl
      shadow-2xl
      h-[650px]
      flex
      flex-col
    "
    >

      {/* Header */}

      <div
        className="
        p-5
        border-b
        border-gray-700
        flex
        items-center
        gap-3
      "
      >

        <div
          className="
          w-3
          h-3
          rounded-full
          bg-green-500
          animate-pulse
        "
        />

        <h2 className="font-bold text-xl">
          AI Shopping Assistant
        </h2>

      </div>

      {/* Messages */}

      <div
        className="
        flex-1
        overflow-y-auto
        p-5
        space-y-4
      "
      >

        {

          messages.length === 0 && (

            <div className="text-gray-400 text-center mt-10">

              Ask anything about products...

            </div>

          )

        }

        {

          messages.map(

            (
              msg,
              index
            ) => (

              <div
                key={index}
                className={`
                flex
                ${
                  msg.role === "user"
                    ? "justify-end"
                    : "justify-start"
                }
              `}
              >

                <div
                  className={`
                  max-w-[80%]
                  rounded-2xl
                  px-4
                  py-3
                  flex
                  gap-3
                  items-start

                  ${
                    msg.role === "user"
                      ? "bg-blue-600"
                      : "bg-gray-800"
                  }
                `}
                >

                  {

                    msg.role === "user"

                      ? <User size={18} />

                      : <Bot size={18} />

                  }

                  <div>

                    {

                      msg.content

                    }

                  </div>

                </div>

              </div>

            )

          )

        }

        {

          loading && (

            <div className="bg-gray-800 rounded-2xl px-4 py-3 w-fit">

              🤖 Thinking...

            </div>

          )

        }

      </div>

      {/* Input */}

      <div
        className="
        border-t
        border-gray-700
        p-4
        flex
        gap-3
      "
      >

        <input

          value={input}

          onChange={(e) =>

            setInput(
              e.target.value
            )

          }

          onKeyDown={(e) => {

            if (
              e.key === "Enter"
            ) {

              sendMessage();

            }

          }}

          placeholder="Ask about products..."

          className="
          flex-1
          bg-gray-800
          rounded-2xl
          px-4
          py-3
          outline-none
        "

        />

        <button

          onClick={sendMessage}

          className="
          bg-blue-600
          hover:bg-blue-700
          rounded-2xl
          px-5
          flex
          items-center
          justify-center
        "

        >

          <SendHorizontal />

        </button>

      </div>

    </div>

  );

}

export default FloatingChat;