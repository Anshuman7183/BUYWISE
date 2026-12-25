import {
  ShoppingBag,
  MessageSquare,
  History,
  GitCompare,
  Sparkles
} from "lucide-react";

interface Props {

  onHome?: () => void;

  onChat?: () => void;

  onHistory?: () => void;

  onCompare?: () => void;

}

function Navbar({

  onHome,

  onChat,

  onHistory,

  onCompare

}: Props) {

  return (

    <nav
      className="
        sticky
        top-0
        z-50
        bg-gray-950/80
        backdrop-blur-xl
        border-b
        border-gray-800
      "
    >

      <div
        className="
          max-w-7xl
          mx-auto
          px-8
          py-5
          flex
          items-center
          justify-between
        "
      >

        {/* Logo */}

        <div
          className="
            flex
            items-center
            gap-3
          "
        >

          <div
            className="
              w-12
              h-12
              rounded-2xl
              bg-gradient-to-r
              from-blue-500
              to-purple-500
              flex
              items-center
              justify-center
            "
          >

            <Sparkles />

          </div>

          <div>

            <h1 className="text-2xl font-bold">

              Product Recommendation Bot

            </h1>

            <p className="text-gray-400 text-sm">

              AI Shopping Assistant

            </p>

          </div>

        </div>

        {/* Navigation */}

        <div className="flex items-center gap-4">

          <button

            onClick={onHome}

            className="
              flex
              items-center
              gap-2
              px-5
              py-3
              rounded-2xl
              bg-gray-900
              hover:bg-gray-800
              transition
            "

          >

            <ShoppingBag size={18} />

            Home

          </button>

          <button

            onClick={onChat}

            className="
              flex
              items-center
              gap-2
              px-5
              py-3
              rounded-2xl
              bg-gray-900
              hover:bg-gray-800
              transition
            "

          >

            <MessageSquare size={18} />

            Chat

          </button>

          <button

            onClick={onHistory}

            className="
              flex
              items-center
              gap-2
              px-5
              py-3
              rounded-2xl
              bg-gray-900
              hover:bg-gray-800
              transition
            "

          >

            <History size={18} />

            History

          </button>

          <button

            onClick={onCompare}

            className="
              flex
              items-center
              gap-2
              px-5
              py-3
              rounded-2xl
              bg-gray-900
              hover:bg-gray-800
              transition
            "

          >

            <GitCompare size={18} />

            Compare

          </button>

        </div>

      </div>

    </nav>

  );

}

export default Navbar;