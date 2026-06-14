import {
  Clock3,
  History
} from "lucide-react";

interface Props {

  queries?: string[];

  onSelect?: (
    query: string
  ) => void;

}

function QueryHistory({

  queries = [

    "Gaming laptop under ₹80k",

    "Best coding monitor",

    "Wireless earbuds",

    "Mechanical keyboard"

  ],

  onSelect

}: Props) {

  if (
    queries.length === 0
  ) {
    return null;
  }

  return (

    <div className="mt-16">

      {/* Header */}

      <div className="flex items-center gap-3 mb-8">

        <History
          className="text-blue-400"
          size={28}
        />

        <h2 className="text-3xl font-bold">

          Recent Queries

        </h2>

      </div>

      {/* Query Pills */}

      <div className="flex flex-wrap gap-4">

        {

          queries.map(

            (query) => (

              <button

                key={query}

                onClick={() =>

                  onSelect?.(
                    query
                  )

                }

                className="
                  flex
                  items-center
                  gap-3
                  px-5
                  py-3
                  rounded-full
                  bg-gray-800/70
                  border
                  border-gray-700
                  hover:border-blue-500
                  hover:bg-gray-700
                  transition-all
                  duration-300
                "

              >

                <Clock3
                  size={16}
                  className="text-gray-400"
                />

                <span>

                  {query}

                </span>

              </button>

            )

          )

        }

      </div>

    </div>

  );

}

export default QueryHistory;