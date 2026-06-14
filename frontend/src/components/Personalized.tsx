import { Sparkles } from "lucide-react";

function Personalized() {

  return (

    <div
      className="
        mt-16
        rounded-3xl
        overflow-hidden
        border
        border-blue-500/30
        bg-gradient-to-r
        from-blue-600/10
        via-purple-600/10
        to-cyan-600/10
        backdrop-blur-xl
        shadow-2xl
        p-8
      "
    >

      <div className="flex items-center gap-3 mb-5">

        <div
          className="
            w-12
            h-12
            rounded-2xl
            bg-blue-600/20
            flex
            items-center
            justify-center
          "
        >

          <Sparkles
            className="text-blue-400"
            size={24}
          />

        </div>

        <h2 className="text-3xl font-bold">
          Personalized Recommendations
        </h2>

      </div>

      <p className="text-gray-300 text-lg leading-relaxed">

        Based on your search history and AI analysis,
        products with strong performance, excellent value,
        and high user satisfaction are prioritized.

      </p>

      <div className="grid md:grid-cols-3 gap-6 mt-8">

        <div
          className="
            bg-gray-900/50
            border
            border-gray-700
            rounded-2xl
            p-5
          "
        >

          <h3 className="font-semibold text-green-400">
            Preferred Category
          </h3>

          <p className="text-gray-300 mt-3">
            Electronics
          </p>

        </div>

        <div
          className="
            bg-gray-900/50
            border
            border-gray-700
            rounded-2xl
            p-5
          "
        >

          <h3 className="font-semibold text-yellow-400">
            AI Focus
          </h3>

          <p className="text-gray-300 mt-3">
            Performance + Value
          </p>

        </div>

        <div
          className="
            bg-gray-900/50
            border
            border-gray-700
            rounded-2xl
            p-5
          "
        >

          <h3 className="font-semibold text-blue-400">
            Recommendation Style
          </h3>

          <p className="text-gray-300 mt-3">
            Balanced & Reliable
          </p>

        </div>

      </div>

    </div>

  );

}

export default Personalized;