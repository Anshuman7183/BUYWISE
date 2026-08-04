import { useEffect, useState } from "react";
import { motion } from "framer-motion";

const agentSteps = [
  {
    agent: "Supervisor Agent",
    status: "Routing user query...",
  },

  {
    agent: "Amazon Agent",
    status: "Fetching Amazon products...",
  },

  {
    agent: "Flipkart Agent",
    status: "Fetching Flipkart products...",
  },

  {
    agent: "Review Agent",
    status: "Analyzing reviews and sentiments...",
  },

  {
    agent: "Ranking Agent",
    status: "Scoring and ranking products...",
  },

  {
    agent: "Recommendation Agent",
    status: "Generating AI recommendations...",
  },
];

function AgentExecution() {
  const [activeStep, setActiveStep] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setActiveStep((prev) =>
        prev < agentSteps.length - 1 ? prev + 1 : 0
      );
    }, 1800);

    return () => clearInterval(interval);
  }, []);

  return (
    <div className="mt-16">

      <h2 className="text-3xl font-bold mb-8">
        Live Agent Execution
      </h2>

      <div className="space-y-5">

        {agentSteps.map((step, index) => {

          const isActive = activeStep === index;

          return (
            <motion.div
              key={step.agent}
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3 }}
              className={`
                p-5 rounded-3xl border backdrop-blur-lg transition-all duration-500 shadow-lg

                ${
                  isActive
                    ? "bg-blue-500/15 border-blue-500 scale-[1.02]"
                    : "bg-gray-900/60 border-gray-700"
                }
              `}
            >
              <div className="flex items-center justify-between">

                <div>

                  <h3 className="font-bold text-lg">
                    {step.agent}
                  </h3>

                  <p className="text-gray-400 mt-2">
                    {step.status}
                  </p>

                </div>

                <div>

                  {isActive ? (
                    <span className="px-3 py-1 rounded-full bg-green-500/20 text-green-400 font-semibold">
                      ACTIVE
                    </span>
                  ) : (
                    <span className="px-3 py-1 rounded-full bg-gray-800 text-gray-500">
                      WAITING
                    </span>
                  )}

                </div>

              </div>

              {isActive && (
                <div className="mt-4 w-full h-2 rounded-full bg-gray-700 overflow-hidden">

                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: "100%" }}
                    transition={{
                      duration: 1.6,
                      repeat: Infinity,
                    }}
                    className="h-full bg-gradient-to-r from-blue-500 to-cyan-400"
                  />

                </div>
              )}

            </motion.div>
          );
        })}

      </div>

    </div>
  );
}

export default AgentExecution;