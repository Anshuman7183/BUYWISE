import { X } from "lucide-react";
import type { Product } from "../types/product";
import ComparisonTable from "./ComparisonTable";

interface Props {
  products: Product[];
  open: boolean;
  onClose: () => void;
}

function ComparisonModal({
  products,
  open,
  onClose,
}: Props) {

  if (!open) return null;

  return (

    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-5">

      <div className="relative w-full max-w-7xl max-h-[90vh] overflow-y-auto rounded-3xl bg-gray-900 border border-gray-700 shadow-2xl">

        {/* Header */}
        <div className="sticky top-0 bg-gray-900 border-b border-gray-700 p-6 flex items-center justify-between z-10">

          <div>

            <h2 className="text-3xl font-bold">
              Product Comparison
            </h2>

            <p className="text-gray-400 mt-2">
              AI-powered side-by-side comparison
            </p>

          </div>

          <button
            onClick={onClose}
            className="
              w-12 h-12
              rounded-full
              bg-gray-800
              hover:bg-red-600
              transition
              flex items-center justify-center
            "
          >
            <X size={24} />
          </button>

        </div>

        {/* Product Cards */}
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 p-6">

          {products.map((product) => (

            <div
              key={product.id}
              className="
                bg-gray-800/60
                border border-gray-700
                rounded-3xl
                overflow-hidden
              "
            >

              <img
                src={
                  product.images?.[0] ||
                  product.image
                }
                alt={product.name}
                className="h-56 w-full object-cover"
              />

              <div className="p-5">

                <h3 className="font-bold text-lg">
                  {product.name}
                </h3>

                <p className="text-green-400 mt-3 text-2xl font-bold">
                    {product.price === null
                      ? "Price unavailable"
                      : `₹${product.price.toLocaleString()}`}
                </p>

                <div className="mt-4 flex justify-between">

                  <span>
                    ⭐ {product.rating}
                  </span>

                  <span className="text-blue-400">
                    {product.source}
                  </span>

                </div>

              </div>

            </div>

          ))}

        </div>

        {/* Comparison Table */}

        <div className="px-6 pb-8">

          <ComparisonTable
            products={products}
          />

        </div>

      </div>

    </div>

  );

}

export default ComparisonModal;
