import {
  Search,
  Sparkles
} from "lucide-react";

interface Props {

  query: string;

  setQuery: (
    value: string
  ) => void;

  onSearch?: () => void;

}

function TypingSearch({

  query,

  setQuery,

  onSearch

}: Props) {

  return (

    <div className="w-full">

      {/* Search Box */}

      <div
        className="
          bg-gray-900/60
          backdrop-blur-xl
          border
          border-gray-700
          rounded-3xl
          p-4
          flex
          items-center
          gap-4
          shadow-xl
        "
      >

        <Search
          className="text-gray-400"
          size={24}
        />

        <input

          type="text"

          value={query}

          onChange={(e) =>

            setQuery(
              e.target.value
            )

          }

          onKeyDown={(e) => {

            if (

              e.key === "Enter"

            ) {

              onSearch?.();

            }

          }}

          placeholder="Search laptops, mobiles, headphones, keyboards..."

          className="
            flex-1
            bg-transparent
            outline-none
            text-lg
            placeholder:text-gray-500
          "

        />

        <button

          onClick={onSearch}

          className="
            bg-blue-600
            hover:bg-blue-700
            px-6
            py-3
            rounded-2xl
            font-semibold
            transition
          "

        >

          Search

        </button>

      </div>

      {/* AI Hint */}

      {

        query.length > 0 &&

        query.length < 3 && (

          <div
            className="
              mt-6
              rounded-2xl
              bg-gray-900/50
              border
              border-gray-700
              p-5
              flex
              items-center
              gap-4
            "
          >

            <Sparkles
              className="text-yellow-400"
              size={22}
            />

            <div>

              <h3 className="font-semibold">

                AI Search Assistant

              </h3>

              <p className="text-gray-400 mt-1">

                Try a more descriptive query like:

                <br />

                <span className="text-blue-400">

                  "Gaming Laptop under ₹80,000"

                </span>

              </p>

            </div>

          </div>

        )

      }

    </div>

  );

}

export default TypingSearch;