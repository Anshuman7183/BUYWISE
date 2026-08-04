import {
  MessageSquare,
  Clock3
} from "lucide-react";

interface ChatItem {

  role: string;

  content: string;

}

interface Props {

  history: ChatItem[];

  onSelect?: (
    query: string
  ) => void;

}

export default function Sidebar({

  history,

  onSelect

}: Props) {

  return (

    <div
      className="
        w-full
        h-full
        bg-gray-900/70
        backdrop-blur-xl
        border
        border-gray-700
        rounded-3xl
        p-6
        shadow-xl
      "
    >

      {/* Header */}

      <div className="flex items-center gap-3 mb-8">

        <MessageSquare
          className="text-blue-400"
          size={24}
        />

        <h2 className="text-2xl font-bold">

          Previous Chats

        </h2>

      </div>

      {

        history.length === 0 ? (

          <div className="text-gray-500">

            No chat history found.

          </div>

        ) : (

          <div className="space-y-4 max-h-[700px] overflow-y-auto">

            {

              history.map(

                (

                  item,

                  index

                ) => (

                  <button

                    key={index}

                    onClick={() =>

                      onSelect?.(
                        item.content
                      )

                    }

                    className="
                      w-full
                      text-left
                      p-4
                      rounded-2xl
                      bg-gray-800/70
                      border
                      border-gray-700
                      hover:border-blue-500
                      hover:bg-gray-800
                      transition
                    "

                  >

                    <div className="flex items-center gap-2 mb-2">

                      <Clock3
                        size={15}
                        className="text-gray-400"
                      />

                      <span
                        className="
                          text-xs
                          uppercase
                          text-blue-400
                          font-semibold
                        "
                      >

                        {item.role}

                      </span>

                    </div>

                    <p
                      className="
                        text-gray-300
                        line-clamp-2
                      "
                    >

                      {item.content}

                    </p>

                  </button>

                )

              )

            }

          </div>

        )

      }

    </div>

  );

}