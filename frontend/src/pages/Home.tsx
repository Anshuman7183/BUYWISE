import { useState } from "react";

import API from "../services/api";

import type { Product }
from "../types/product";

import Navbar
from "../components/Navbar";

import TypingSearch
from "../components/TypingSearch";

import SkeletonLoader
from "../components/SkeletonLoader";

import ProductCard
from "../components/ProductCard";

import ProductModal
from "../components/ProductModal";

import ComparisonModal
from "../components/ComparisonModal";

import AgentMonitor
from "../components/AgentMonitor";

import FloatingChat
from "../components/FloatingChat";

export default function Home() {

  const [query, setQuery] =
    useState("");

  const [products, setProducts] =
    useState<Product[]>([]);

  const [loading, setLoading] =
    useState(false);

  const [selectedProduct, setSelectedProduct] =
    useState<Product | null>(null);

  const [compareProducts, setCompareProducts] =
    useState<Product[]>([]);

  async function handleSearch() {

    if (!query.trim()) return;

    try {

      setLoading(true);

      const response =
        await API.post(

          "/api/langgraph",

          {

            query,

            threadId: "user1"

          }

        );

      setProducts(
        response.data.products || []
      );

    }

    catch (error) {

      console.error(
        "Search failed",
        error
      );

    }

    finally {

      setLoading(false);

    }

  }

  function handleCompare(
    product: Product
  ) {

    if (

      compareProducts.find(
        p => p.id === product.id
      )

    ) {

      return;

    }

    if (

      compareProducts.length >= 3

    ) {

      return;

    }

    setCompareProducts(

      prev => [

        ...prev,

        product

      ]

    );

  }

  return (

    <div className="min-h-screen bg-gray-950 text-white">

      <Navbar />

      <div className="max-w-7xl mx-auto px-6 py-10">

        {/* Search */}

        <TypingSearch

          query={query}

          setQuery={setQuery}

          onSearch={handleSearch}

        />

        {/* Agent Monitor */}

        <AgentMonitor />

        {/* Loading */}

        {

          loading &&

          <SkeletonLoader />

        }

        {/* Products */}

        {

          !loading &&

          products.length > 0 && (

            <div
              className="
                mt-12
                grid
                grid-cols-1
                md:grid-cols-2
                xl:grid-cols-3
                gap-8
              "
            >

              {

                products.map(

                  (

                    product,

                    index

                  ) => (

                    <ProductCard

                      key={product.id}

                      product={product}

                      index={index}

                      onCompare={handleCompare}

                      onView={setSelectedProduct}

                    />

                  )

                )

              }

            </div>

          )

        }

      </div>

      {/* Product Modal */}

      <ProductModal

        product={selectedProduct}

        onClose={() =>

          setSelectedProduct(
            null
          )

        }

      />

      {/* Comparison */}

      <ComparisonModal
  open={compareProducts.length >= 2}
  products={compareProducts}
  onClose={() =>
    setCompareProducts([])
  }
/>

      {/* Chat */}

      <div
        className="
          fixed
          bottom-6
          right-6
          w-[380px]
          z-50
        "
      >

        <FloatingChat />

      </div>

    </div>

  );

}