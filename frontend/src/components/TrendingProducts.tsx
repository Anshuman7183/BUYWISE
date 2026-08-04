import {
  TrendingUp,
  Flame
} from "lucide-react";

interface Props {

  trends?: string[];

  onSelect?: (
    query: string
  ) => void;

}

function TrendingProducts({

  trends = [

    "Gaming Laptop under ₹80000",

    "Best Wireless Earbuds",

    "Mechanical Keyboard",

    "AI Coding Monitor",

    "MacBook Alternatives",

    "RTX Gaming Laptop",

    "Best Smartphones Under ₹30000",

    "Noise Cancelling Headphones"

  ],

  onSelect

}: Props) {

  return (

    <div className="mt-16">

      {/* Header */}

      <div className="flex items-center gap-3 mb-8">

        <TrendingUp
          size={28}
          className="text-orange-400"
        />

        <h2 className="text-3xl font-bold">

          Trending Searches

        </h2>

      </div>

      {/* Trending Pills */}

      <div className="flex flex-wrap gap-4">

        {

          trends.map(

            (
              item,
              index
            ) => (

              <button

                key={item}

                onClick={() =>

                  onSelect?.(
                    item
                  )

                }

                className="
                  flex
                  items-center
                  gap-3
                  px-6
                  py-4
                  rounded-2xl
                  bg-gray-800/70
                  border
                  border-gray-700
                  hover:border-orange-500
                  hover:bg-gray-700
                  transition-all
                  duration-300
                "

              >

                {

                  index < 3 && (

                    <Flame
                      size={18}
                      className="text-orange-400"
                    />

                  )

                }

                <span>

                  {item}

                </span>

              </button>

            )

          )

        }

      </div>

    </div>

  );

}

export default TrendingProducts;