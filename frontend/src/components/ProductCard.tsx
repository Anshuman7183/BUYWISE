import {
  ShoppingCart,
  ChevronDown,
  Heart,
  Star,
} from "lucide-react";

import { useState } from "react";
import { motion } from "framer-motion";
import {
  formatPrice
}
from "../utils/formatPrice";

import type { Product } from "../types/product";

interface ProductProps {
  product: Product;
  index?: number;
  onCompare?: (product: Product) => void;
  onView?: (product: Product) => void;
}

function ProductCard({
  product,
  index = 0,
  onCompare,
  onView,
}: ProductProps) {

  const [showReason, setShowReason] =
    useState(false);

  const [favorite, setFavorite] =
    useState(
      localStorage.getItem(
        `wishlist-${product.id}`
      ) === "true"
    );

  const [imageIndex, setImageIndex] =
    useState(0);

  function toggleWishlist() {

    const value = !favorite;

    setFavorite(value);

    localStorage.setItem(
      `wishlist-${product.id}`,
      String(value)
    );

  }

  const images =
    product.images?.length
      ? product.images
      : [product.image];

  const confidence =
    product.confidence ??
    product.aiScore ??
    90;

  const sentiment =
    product.sentimentScore ??
    85;

  return (

    <motion.div

      whileHover={{
        scale: 1.02,
      }}

      className="
      relative
      overflow-hidden
      rounded-3xl
      bg-gray-900/70
      backdrop-blur-xl
      border border-white/10
      shadow-2xl
      transition
    "

    >

      {/* Gradient Border */}
      <div
        className="
        absolute inset-0
        rounded-3xl
        p-[1px]
        bg-gradient-to-r
        from-blue-500
        via-purple-500
        to-pink-500
        -z-10
      "
      />

      {/* Top Pick */}
      {index === 0 && (

        <div
          className="
          absolute
          top-4
          left-4
          z-20
          bg-yellow-500
          text-black
          px-4
          py-1
          rounded-full
          font-bold
        "
        >
          ⭐ Top Pick
        </div>

      )}

      {/* Best Deal */}
      <div
        className="
        absolute
        top-4
        right-20
        z-20
        bg-red-500
        px-3
        py-1
        rounded-full
        text-sm
        font-semibold
      "
      >
        🔥 Best Deal
      </div>

      {/* Image */}
      <div className="relative">

        <motion.img
          key={imageIndex}
          src={images[imageIndex]}
          alt={product.name}
          className="h-60 w-full object-cover"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
        />

        {/* Wishlist */}

        <button
          onClick={toggleWishlist}
          className="
          absolute
          right-4
          top-4
          bg-black/50
          p-3
          rounded-full
        "
        >

          <Heart
            fill={
              favorite
                ? "red"
                : "none"
            }
            className={
              favorite
                ? "text-red-500"
                : "text-white"
            }
          />

        </button>

        {/* Previous */}

        <button
          className="
          absolute
          left-3
          top-1/2
          -translate-y-1/2
          bg-black/60
          px-3
          py-2
          rounded-full
        "
          onClick={() =>
            setImageIndex(
              (prev) =>
                (prev - 1 + images.length)
                % images.length
            )
          }
        >
          ◀
        </button>

        {/* Next */}

        <button
          className="
          absolute
          right-3
          top-1/2
          -translate-y-1/2
          bg-black/60
          px-3
          py-2
          rounded-full
        "
          onClick={() =>
            setImageIndex(
              (prev) =>
                (prev + 1)
                % images.length
            )
          }
        >
          ▶
        </button>

      </div>

      <div className="p-6">

        {/* Title */}

        <div className="flex justify-between gap-3">

          <h2 className="text-2xl font-bold">

            {product.name}

          </h2>

          <div
            className={`
            px-3 py-1 rounded-full text-sm font-semibold

            ${
              product.source === "Amazon"
                ? "bg-yellow-500 text-black"
                : "bg-blue-600"
            }
          `}
          >

            {product.source}

          </div>

        </div>

        {/* Rating */}

        <div className="mt-3 flex items-center gap-2">

          <Star
            fill="gold"
            color="gold"
            size={18}
          />

          <span>

            {product.rating ?? 4.5}

          </span>

        </div>

        {/* AI Badge */}

        <div className="mt-4">

          <span
            className="
            bg-green-500
            text-black
            px-3
            py-1
            rounded-full
            font-bold
          "
          >

            AI Match {confidence}%

          </span>

        </div>

        {/* Confidence */}

        <div className="mt-5">

          <div className="flex justify-between text-sm">

            <span>Confidence</span>

            <span>{confidence}%</span>

          </div>

          <div className="bg-gray-700 h-3 rounded-full mt-2">

            <motion.div

              initial={{
                width: 0,
              }}

              animate={{
                width: `${confidence}%`,
              }}

              transition={{
                duration: 1,
              }}

              className="
              bg-green-500
              h-3
              rounded-full
            "

            />

          </div>

        </div>

        {/* Summary */}

        <p className="text-gray-300 mt-5">

          {product.summary ||
            product.reviewSummary}

        </p>

        {/* Why Recommended */}

        <button
          className="
          mt-5
          flex
          items-center
          gap-2
          text-blue-400
        "
          onClick={() =>
            setShowReason(
              !showReason
            )
          }
        >

          Why Recommended

          <motion.div
            animate={{
              rotate:
                showReason
                  ? 180
                  : 0,
            }}
          >

            <ChevronDown />

          </motion.div>

        </button>

        {

          showReason &&

          <motion.div

            initial={{
              opacity: 0,
              y: -10,
            }}

            animate={{
              opacity: 1,
              y: 0,
            }}

            className="
            mt-3
            p-4
            rounded-xl
            bg-gray-800
          "

          >

            {product.reason ||
              product.aiRecommendation}

          </motion.div>

        }

        {/* Sentiment */}

        <div className="mt-6">

          <div className="flex justify-between text-sm">

            <span>

              Review Sentiment

            </span>

            <span>

              😊 {sentiment}%

            </span>

          </div>

          <div className="bg-gray-700 h-2 rounded-full mt-2">

            <div

              className="
              bg-green-500
              h-2
              rounded-full
            "

              style={{
                width:
                  `${sentiment}%`,
              }}

            />

          </div>

        </div>

        {/* Price */}

        <div className="mt-6 text-3xl font-bold text-green-400">

          {formatPrice(product.price)}


        </div>

        {/* Buttons */}

        <div className="mt-6 flex gap-3">

          <button
            onClick={() =>
              onCompare?.(
                product
              )
            }
            className="
            flex-1
            bg-purple-600
            py-3
            rounded-xl
            font-semibold
            hover:bg-purple-700
          "
          >
            Compare
          </button>

          <button
            onClick={() =>
              onView?.(
                product
              )
            }
            className="
            flex-1
            bg-gray-700
            py-3
            rounded-xl
            font-semibold
            hover:bg-gray-600
          "
          >
            View
          </button>

        </div>

        {/* Buy */}

        <button

          onClick={() => {

            if (product.buyUrl) {

              window.open(
                product.buyUrl,
                "_blank"
              );

            }

          }}

          className="
          mt-5
          w-full
          bg-green-600
          hover:bg-green-700
          py-4
          rounded-xl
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

      </div>

    </motion.div>

  );

}

export default ProductCard;