import { motion } from "framer-motion";
import {
  ShoppingCart,
  Star,
  X,
  Sparkles,
} from "lucide-react";
import {
  formatPrice
}
from "../utils/formatPrice";
import type { Product } from "../types/product";

interface Props {
  product: Product | null;
  onClose: () => void;
}

function ProductModal({
  product,
  onClose,
}: Props) {

  if (!product) return null;

  return (

    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-5">

      <motion.div

        initial={{
          scale: 0.9,
          opacity: 0,
        }}

        animate={{
          scale: 1,
          opacity: 1,
        }}

        className="
          relative
          w-full
          max-w-5xl
          max-h-[90vh]
          overflow-y-auto
          rounded-3xl
          bg-gray-900
          border
          border-gray-700
          shadow-2xl
        "

      >

        {/* Close Button */}

        <button

          onClick={onClose}

          className="
            absolute
            top-5
            right-5
            z-20
            bg-gray-800
            hover:bg-red-600
            transition
            w-12
            h-12
            rounded-full
            flex
            items-center
            justify-center
          "

        >

          <X size={22} />

        </button>

        {/* Image */}

        <img

          src={
            product.images?.[0] ||
            product.image
          }

          alt={product.name}

          className="
            w-full
            h-96
            object-cover
          "

        />

        <div className="p-8">

          {/* Title */}

          <div className="flex justify-between items-center gap-5">

            <h1 className="text-4xl font-bold">

              {product.name}

            </h1>

            <span
              className="
                px-4
                py-2
                rounded-full
                bg-blue-600
                text-sm
              "
            >

              {product.source}

            </span>

          </div>

          {/* Price */}

          <div className="mt-6 text-4xl font-bold text-green-400">

            {formatPrice(product.price)}

          </div>

          {/* Rating */}

          <div className="mt-4 flex items-center gap-2">

            <Star
              size={18}
              className="text-yellow-400"
            />

            <span>

              {product.rating}

            </span>

          </div>

          {/* AI Score */}

          <div className="mt-6">

            <div className="flex justify-between mb-2">

              <span>

                AI Match Score

              </span>

              <span className="font-bold text-green-400">

                {product.aiScore ?? 90}

              </span>

            </div>

            <div className="bg-gray-700 h-3 rounded-full overflow-hidden">

              <motion.div

                initial={{
                  width: 0,
                }}

                animate={{
                  width: `${
                    product.aiScore ??
                    90
                  }%`,
                }}

                transition={{
                  duration: 1,
                }}

                className="bg-green-500 h-3"

              />

            </div>

          </div>

          {/* AI Recommendation */}

          <div
            className="
              mt-8
              p-6
              rounded-2xl
              border
              border-blue-500/30
              bg-blue-600/10
            "
          >

            <div className="flex items-center gap-3 mb-4">

              <Sparkles
                className="text-blue-400"
              />

              <h2 className="text-xl font-bold">

                AI Recommendation

              </h2>

            </div>

            <p className="text-gray-300 leading-relaxed">

              {
                product.aiRecommendation ||
                "Highly recommended based on price, performance and customer reviews."
              }

            </p>

          </div>

          {/* Review Summary */}

          <div
            className="
              mt-8
              p-6
              rounded-2xl
              bg-gray-800
              border
              border-gray-700
            "
          >

            <h2 className="text-xl font-bold mb-4">

              Review Summary

            </h2>

            <p className="text-gray-300 leading-relaxed">

              {
                product.reviewSummary ||
                product.summary ||
                "Positive user feedback and excellent overall value."
              }

            </p>

          </div>

          {/* Action Buttons */}

          <div className="mt-10 flex gap-4">

            <button

              onClick={() => {

                if (
                  product.buyUrl
                ) {

                  window.open(
                    product.buyUrl,
                    "_blank"
                  );

                }

              }}

              className="
                flex-1
                bg-green-600
                hover:bg-green-700
                py-4
                rounded-2xl
                flex
                items-center
                justify-center
                gap-3
                font-bold
              "

            >

              <ShoppingCart size={20} />

              Buy Now

            </button>

            <button

              onClick={onClose}

              className="
                flex-1
                bg-gray-700
                hover:bg-red-600
                py-4
                rounded-2xl
                font-bold
                transition
              "

            >

              Close

            </button>

          </div>

        </div>

      </motion.div>

    </div>

  );

}

export default ProductModal;