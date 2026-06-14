import { useEffect, useState } from "react";

import {
  Bot,
  Cpu,
  Moon,
  Sun,
  Search,
} from "lucide-react";

import API from "./services/api";

import ProductCard from "./components/ProductCard";
import AIThinking from "./components/AIThinking";
import FloatingChat from "./components/FloatingChat";
import QueryHistory from "./components/QueryHistory";
import TypingSearch from "./components/TypingSearch";
import TrendingProducts from "./components/TrendingProducts";
import AgentMonitor from "./components/AgentMonitor";
import Personalized from "./components/Personalized";
import ComparisonTable from "./components/ComparisonTable";
import ProductModal from "./components/ProductModal";
import SkeletonLoader from "./components/SkeletonLoader";

import type { Product } from "./types/product";

function App() {

  // Theme
  const [darkMode, setDarkMode] =
    useState(true);

  // Floating chat
  const [chatOpen, setChatOpen] =
    useState(false);

  // AI Pipeline
  const [pipelineStep, setPipelineStep] =
    useState(0);

  // Search query
  const [query, setQuery] =
    useState("");

  // Products
  const [products, setProducts] =
    useState<Product[]>([]);

  // Loading
  const [loading, setLoading] =
    useState(false);

  // Filters
  const [selectedCategory, setSelectedCategory] =
    useState("All");

  const [selectedBudget, setSelectedBudget] =
    useState("All");

  // Compare products
  const [compareProducts, setCompareProducts] =
    useState<Product[]>([]);

  // Product modal
  const [selectedProduct, setSelectedProduct] =
    useState<Product | null>(null);

  // Active agents
  const [activeAgents, setActiveAgents] =
    useState<string[]>([]);



  // Test backend connection
  useEffect(() => {

    API.get("/")
      .then((res) => {

        console.log(
          "Backend Connected:",
          res.data
        );

      })
      .catch((err) => {

        console.error(
          "Backend Error:",
          err
        );

      });

  }, []);

  // Activate agents according to query
  const activateAgents = (
    query: string
  ) => {

    const lower =
      query.toLowerCase();

    const agents: string[] = [];

    if (
      lower.includes("gaming") ||
      lower.includes("rtx")
    ) {

      agents.push(
        "GPU Ranking Agent"
      );

    }

    if (
      lower.includes("camera") ||
      lower.includes("iphone")
    ) {

      agents.push(
        "Camera Analysis Agent"
      );

    }

    if (
      lower.includes("coding") ||
      lower.includes("developer")
    ) {

      agents.push(
        "Productivity Agent"
      );

    }

    if (
      lower.includes("battery")
    ) {

      agents.push(
        "Battery Optimization Agent"
      );

    }

    agents.push(
      "Amazon Agent"
    );

    agents.push(
      "Flipkart Agent"
    );

    setActiveAgents(
      agents
    );

  };

  // Search handler
  const handleSearch = async (
    value: string
  ) => {

    if (
      !value.trim()
    ) return;

    setQuery(
      value
    );

    activateAgents(
      value
    );

    try {

      setLoading(
        true
      );

      setPipelineStep(
        0
      );

      setTimeout(
        () => setPipelineStep(1),
        500
      );

      setTimeout(
        () => setPipelineStep(2),
        1000
      );

      setTimeout(
        () => setPipelineStep(3),
        1500
      );

      setTimeout(
        () => setPipelineStep(4),
        2000
      );

      setTimeout(
        () => setPipelineStep(5),
        2500
      );

      setTimeout(
        () => setPipelineStep(6),
        3000
      );

      const response =
        await API.post(
          "/recommend",
          {
            query: value,
          }
        );

      setProducts(
        response.data.products || []
      );

      

    }
    catch (error) {

      console.error(
        "Search Error:",
        error
      );

    }
    finally {

      setLoading(
        false
      );

      setTimeout(() => {

  setPipelineStep(6);

}, 500);

    }

  };
  const filteredProducts = products.filter(
  (product) => {

    let categoryMatch = true;
    let budgetMatch = true;

    // Category
    if (
      selectedCategory !== "All"
    ) {

      categoryMatch =
        product.category ===
        selectedCategory;

    }

    // Budget
    if (
      selectedBudget === "Under 30K"
    ) {

      budgetMatch =
        product.price <= 30000;

    }

    else if (
      selectedBudget === "Under 50K"
    ) {

      budgetMatch =
        product.price <= 50000;

    }

    else if (
      selectedBudget === "Under 80K"
    ) {

      budgetMatch =
        product.price <= 80000;

    }

    else if (
      selectedBudget === "Under 1L"
    ) {

      budgetMatch =
        product.price <= 100000;

    }

    return (
      categoryMatch &&
      budgetMatch
    );

  }
);

  return (

    <div
      className={
        darkMode
          ? "min-h-screen bg-gradient-to-br from-gray-950 via-gray-900 to-black text-white"
          : "min-h-screen bg-gradient-to-br from-gray-100 via-white to-gray-200 text-black"
      }
    >

      {/* NAVBAR */}
      <nav
        className={
          darkMode
            ? "h-20 border-b border-gray-800 backdrop-blur-lg bg-black/30 sticky top-0 z-50"
            : "h-20 border-b border-gray-300 backdrop-blur-lg bg-white/70 sticky top-0 z-50"
        }
      >

        <div className="h-full px-4 md:px-8 flex items-center justify-between">

          {/* LEFT */}
          <div className="flex items-center gap-3">


            <Bot
              size={36}
              className="text-blue-500"
            />

            <h1 className="text-xl md:text-3xl font-bold">

              Product Recommendation Bot

            </h1>

          </div>

          {/* RIGHT */}
          <button
            onClick={() =>
              setDarkMode(!darkMode)
            }
            className={
              darkMode
                ? "p-3 rounded-xl bg-gray-800 hover:bg-gray-700 transition"
                : "p-3 rounded-xl bg-gray-200 hover:bg-gray-300 transition"
            }
          >
            {darkMode ? (
  <Sun size={22}/>
) : (
  <Moon size={22}/>
)}
          </button>

        </div>
      </nav>

      <div className="flex">

        {/* SIDEBAR */}
        <aside
          className={
            darkMode
              ? "hidden lg:block w-96 min-h-screen border-r border-gray-800 p-6 sticky top-20"
              : "hidden lg:block w-96 min-h-screen border-r border-gray-300 p-6 sticky top-20 bg-white"
          }
        >

          <h2 className="text-2xl font-bold mb-8 flex items-center gap-2">

            <Cpu className="text-blue-500" />

            AI Agents

          </h2>
          <h3 className="mt-8 mb-4 font-semibold text-xl">
Active AI Agents
</h3>
<div className="mt-8">

  <h3 className="font-semibold mb-3">
    System Status
  </h3>

  <div className="space-y-4">

  <div className="
  bg-gray-800/60
  border border-gray-700
  rounded-xl
  px-4 py-3
  flex items-center gap-3
  ">

    <div className="w-3 h-3 rounded-full bg-green-500 animate-pulse" />

    Backend Connected

  </div>

  <div className="
  bg-gray-800/60
  border border-gray-700
  rounded-xl
  px-4 py-3
  flex items-center gap-3
  ">

    <div className="w-3 h-3 rounded-full bg-green-500 animate-pulse" />

    Ollama Running

  </div>

</div>

</div>
{/* AI PIPELINE */}
<div className="mt-8">

  <h3 className="font-semibold text-xl mb-4">
AI Pipeline
</h3>

  <AIThinking
  currentStep={pipelineStep}
/>
</div>

<div className="space-y-3">

  {activeAgents.length === 0 ? (

    <div className="text-gray-500 text-sm">
      No agents active
    </div>

  ) : (

    activeAgents.map((agent) => (

      <div
        key={agent}
        className="
        flex items-center gap-3
        bg-gray-800/60
        border border-gray-700
        rounded-xl
        px-4 py-3
        hover:border-blue-500
        transition
        "
      >

        <div className="w-3 h-3 rounded-full bg-green-500 animate-pulse" />

        <span className="font-medium">
          {agent}
        </span>

      </div>

    ))

  )}

</div>


         {/* AGENT MONITOR */}
<div className="mt-8">

  <h3 className="font-semibold mb-3">
    Agent Execution
  </h3>

  <AgentMonitor
    agents={activeAgents}
  />

</div>

          {/* FILTERS */}
<div className="mt-10">

  <h2 className="text-2xl font-bold mb-5">
    Product Filters
  </h2>

  <div className="space-y-5">

    {/* CATEGORY FILTER */}
    <div>

      <label className="block text-sm font-medium mb-2 text-gray-400">
        Category
      </label>

      <select
        value={selectedCategory}
        onChange={(e) =>
          setSelectedCategory(e.target.value)
        }
        className={
          darkMode
            ? "w-full bg-gray-800 p-3 rounded-xl border border-gray-700 focus:border-blue-500 outline-none"
            : "w-full bg-white p-3 rounded-xl border border-gray-300 focus:border-blue-500 outline-none"
        }
      >

        <option value="All">
          All Categories
        </option>

        <option value="Laptop">
          Laptops
        </option>

        <option value="Mobile">
          Mobiles
        </option>

        <option value="Headphone">
          Headphones
        </option>

        <option value="Monitor">
          Monitors
        </option>

      </select>

    </div>

    {/* BUDGET FILTER */}
    <div>

      <label className="block text-sm font-medium mb-2 text-gray-400">
        Budget Range
      </label>

      <select
        value={selectedBudget}
        onChange={(e) =>
          setSelectedBudget(e.target.value)
        }
        className={
          darkMode
            ? "w-full bg-gray-800 p-3 rounded-xl border border-gray-700 focus:border-blue-500 outline-none"
            : "w-full bg-white p-3 rounded-xl border border-gray-300 focus:border-blue-500 outline-none"
        }
      >

        <option value="All">
          All Budgets
        </option>

        <option value="Under 30K">
          Under ₹30,000
        </option>

        <option value="Under 50K">
          Under ₹50,000
        </option>

        <option value="Under 80K">
          Under ₹80,000
        </option>

        <option value="Under 1L">
          Under ₹1,00,000
        </option>

        <option value="Premium">
          Premium
        </option>

      </select>

    </div>

  </div>

</div>

        </aside>

        {/* MAIN */}
        <main
className="
flex-1
px-4
md:px-8
lg:px-10
py-8
overflow-hidden
max-w-[1700px]
mx-auto
w-full
"
>

          {/* HERO */}
          <div className="max-w-6xl">

            <h1 className="text-5xl md:text-7xl font-bold leading-tight">

              Discover AI-Powered

              <span className="text-blue-500">
                {" "}Product Recommendations
              </span>

            </h1>

            <p className="text-gray-400 text-lg mt-6 max-w-3xl leading-8">

              Multi-agent GenAI ecommerce assistant that intelligently analyzes
              products, reviews, and pricing across platforms.

            </p>
          </div>  

            {/* SEARCH */}

<div
  className="
  flex
  items-stretch
  mt-10
  max-w-5xl
"
>

  <div className="flex-1">

    <TypingSearch
      query={query}
      setQuery={setQuery}
    />

  </div>

  <button
    type="button"
    title="Search Products"
    onClick={() => handleSearch(query)}
    className="
    ml-3
    h-12
    px-6
    bg-blue-600
    hover:bg-blue-700
    rounded-xl
    font-medium
    flex
    items-center
    justify-center
    gap-2
    whitespace-nowrap
    "
  >

    <Search size={20} />

    Search

  </button>

</div>

          {/* CHAT */}
          {/* <ChatSection /> */}

      

          {/* LOADING */}
          {
loading && (

<div className="mt-12">

  <div className="mb-8">

    <h2 className="text-3xl font-bold text-blue-400">

      AI Agents Processing...

    </h2>

    <p className="text-gray-400 mt-3">

      Fetching products, analyzing reviews and generating recommendations.

    </p>

  </div>

  <SkeletonLoader />

</div>

)
}

          {/* PRODUCTS */}

<div className="mt-16">

  <div>

    <h2 className="text-4xl font-bold">
      AI Ranked Products
    </h2>

    <p className="text-gray-400 mt-2">
      {filteredProducts.length} products found
    </p>

  </div>

  {

    filteredProducts.length === 0 ? (

      <div
        className="
        mt-10
        bg-gray-800/60
        backdrop-blur-xl
        border border-gray-700
        rounded-3xl
        text-center
        p-14
        "
      >

        <div className="text-7xl">
          🔍
        </div>

        <h2 className="text-3xl font-bold mt-5">
          No Products Found
        </h2>

        <p className="text-gray-400 mt-4">
          Try searching for:
        </p>

      </div>

    ) : (

      <>

        <div
          className="
          mb-8
          bg-gray-800/50
          border border-gray-700
          rounded-2xl
          p-5
          flex
          justify-between
          items-center
          "
        >

          <div>

            <h3 className="font-semibold">
              Search Results
            </h3>

            <p className="text-gray-400">
              {filteredProducts.length} recommendations generated
            </p>

          </div>

          <div className="text-green-400 font-bold">
            AI Ranked
          </div>

        </div>

        <div
          className="
          grid
          grid-cols-1
          md:grid-cols-2
          xl:grid-cols-3
          gap-10
          "
        >

          {

            filteredProducts.map(
              (
                product,
                index
              ) => (

                <ProductCard
                  key={product.id}
                  product={product}
                  index={index}
                  onCompare={(product) => {

                    const exists =
                      compareProducts.find(
                        p => p.id === product.id
                      );

                    if (!exists) {

                      setCompareProducts([
                        ...compareProducts,
                        product
                      ]);

                    }

                  }}
                  onView={(product) =>
                    setSelectedProduct(product)
                  }
                />

              )
            )

          }

        </div>

      </>

    )

  }

</div>

{/* COMPARISON */}
          {
compareProducts.length > 1 && (

<div className="mt-24">

  <ComparisonTable
    products={compareProducts}
  />

</div>

)
}
          {/* TRENDING */}
          <div className="mt-24">
  <TrendingProducts />
</div>

          {/* PERSONALIZED */}
          <div className="mt-24">
  <Personalized />
</div>

          {/* HISTORY */}
          <div className="mt-24">
  <QueryHistory />
</div>

          {/* FOOTER */}
          <footer className="mt-32 border-t border-gray-800 pt-12 pb-12">

  <div className="flex flex-col md:flex-row justify-between gap-10">

    <div>

      <h2 className="text-3xl font-bold">

       AI Product Recommendation Bot

      </h2>

      <p className="text-gray-400 mt-3">

        Multi-Agent GenAI Ecommerce Intelligence Platform

      </p>

      <p className="text-gray-500 mt-2">

        LangGraph • Ollama • React • TypeScript

      </p>

    </div>

    <div className="flex gap-4 flex-wrap">

      <div className="px-5 py-3 rounded-full bg-gray-800 border border-gray-700">

        Llama 3

      </div>

      <div className="px-5 py-3 rounded-full bg-gray-800 border border-gray-700">

        Mistral

      </div>

      <div className="px-5 py-3 rounded-full bg-gray-800 border border-gray-700">

        LangGraph

      </div>

      <div className="px-5 py-3 rounded-full bg-gray-800 border border-gray-700">

        Ollama

      </div>

    </div>

  </div>

</footer>

</main>

</div> {/* closes <div className="flex"> */}

{/* PRODUCT MODAL */}
{selectedProduct && (
  <ProductModal
    product={selectedProduct}
    onClose={() => setSelectedProduct(null)}
  />
)}

{/* FLOATING AI BUTTON */}
<button
  onClick={() => setChatOpen(!chatOpen)}
  className="
    fixed
    bottom-8
    right-8
    w-16
    h-16
    rounded-full
    bg-blue-600
    shadow-2xl
    hover:bg-blue-700
    hover:scale-110
    transition
    flex
    items-center
    justify-center
    z-50
  "
>
  <Bot size={30} />
</button>

{/* FLOATING CHAT */}
{
  chatOpen && (
    <div
      className="
      fixed
      bottom-28
      right-8
      w-[400px]
      max-w-[90vw]
      z-50
      "
    >
      <FloatingChat />
    </div>
  )
}

</div>

);
}

export default App;