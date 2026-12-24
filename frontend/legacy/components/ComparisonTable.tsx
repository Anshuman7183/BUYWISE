import type { Product } from "../types/product";
import {
  formatPrice
}
from "../utils/formatPrice";
interface Props {
  products: Product[];
}

function ComparisonTable({
  products,
}: Props) {

  if (products.length === 0) {
    return null;
  }

  return (

    <div className="mt-20">

      <h2 className="text-3xl font-bold mb-8">
        Product Comparison
      </h2>

      <div className="overflow-x-auto rounded-3xl border border-gray-700 bg-gray-900/60 backdrop-blur-xl shadow-xl">

        <table className="w-full">

          <thead className="bg-gray-800">

            <tr>

              <th className="p-5 text-left">
                Feature
              </th>

              {products.map((product) => (

                <th
                  key={product.id}
                  className="p-5 text-left min-w-[250px]"
                >
                  {product.name}
                </th>

              ))}

            </tr>

          </thead>

          <tbody>

            {/* Price */}
            <tr className="border-t border-gray-700">

              <td className="p-5 font-semibold">
                Price
              </td>

              {products.map((product) => (

                <td
                  key={product.id}
                  className="p-5"
                >
                  {formatPrice(product.price)}
                </td>

              ))}

            </tr>

            {/* Rating */}
            <tr className="border-t border-gray-700">

              <td className="p-5 font-semibold">
                Rating
              </td>

              {products.map((product) => (

                <td
                  key={product.id}
                  className="p-5"
                >
                  ⭐ {product.rating}
                </td>

              ))}

            </tr>

            {/* Reviews */}
            <tr className="border-t border-gray-700">

              <td className="p-5 font-semibold">
                Reviews
              </td>

              {products.map((product) => (

                <td
                  key={product.id}
                  className="p-5"
                >
                  {product.reviewCount}
                </td>

              ))}

            </tr>

            {/* Source */}
            <tr className="border-t border-gray-700">

              <td className="p-5 font-semibold">
                Source
              </td>

              {products.map((product) => (

                <td
                  key={product.id}
                  className="p-5"
                >
                  {product.source}
                </td>

              ))}

            </tr>

            {/* AI Score */}
            <tr className="border-t border-gray-700">

              <td className="p-5 font-semibold">
                AI Score
              </td>

              {products.map((product) => (

                <td
                  key={product.id}
                  className="p-5 text-green-400 font-bold"
                >
                  {product.aiScore ?? 90}
                </td>

              ))}

            </tr>

            {/* AI Recommendation */}
            <tr className="border-t border-gray-700">

              <td className="p-5 font-semibold">
                AI Recommendation
              </td>

              {products.map((product) => (

                <td
                  key={product.id}
                  className="p-5 text-gray-300"
                >
                  {product.aiRecommendation ??
                    product.reviewSummary ??
                    "Highly recommended"}
                </td>

              ))}

            </tr>

          </tbody>

        </table>

      </div>

    </div>

  );

}

export default ComparisonTable;