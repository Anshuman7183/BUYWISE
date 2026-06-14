import {
  Bot,
  Search,
  ShoppingBag,
  MessageSquareText,
  BarChart3,
  Sparkles
} from "lucide-react";

const agents = [
  {
    name: "Supervisor Agent",
    icon: Bot,
    description: "Routes user queries to appropriate workflow",
    status: "Active"
  },

  {
    name: "Amazon Agent",
    icon: Search,
    description: "Fetches Amazon products",
    status: "Ready"
  },

  {
    name: "Flipkart Agent",
    icon: ShoppingBag,
    description: "Fetches Flipkart products",
    status: "Ready"
  },

  {
    name: "Review Agent",
    icon: MessageSquareText,
    description: "Analyzes reviews and sentiments",
    status: "Ready"
  },

  {
    name: "Ranking Agent",
    icon: BarChart3,
    description: "Ranks products based on scores",
    status: "Ready"
  },

  {
    name: "Recommendation Agent",
    icon: Sparkles,
    description: "Generates AI recommendations",
    status: "Ready"
  }
];

function AgentMonitor() {

  return (

    <div className="mt-16">

      <h2 className="text-3xl font-bold mb-8">
        Agent Monitor
      </h2>

      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">

        {agents.map((agent) => {

          const Icon = agent.icon;

          return (

            <div
              key={agent.name}
              className="
                bg-gray-900/60
                backdrop-blur-xl
                border
                border-gray-700
                rounded-3xl
                p-6
                hover:border-blue-500
                transition
                shadow-xl
              "
            >

              <div className="flex items-center justify-between">

                <div className="flex items-center gap-3">

                  <div className="
                    w-12
                    h-12
                    rounded-2xl
                    bg-blue-600/20
                    flex
                    items-center
                    justify-center
                  ">
                    <Icon
                      size={24}
                      className="text-blue-400"
                    />
                  </div>

                  <div>

                    <h3 className="font-bold text-lg">
                      {agent.name}
                    </h3>

                    <p className="text-gray-400 text-sm mt-1">
                      {agent.description}
                    </p>

                  </div>

                </div>

              </div>

              <div className="mt-5 flex items-center justify-between">

                <span className="text-gray-400">
                  Status
                </span>

                <span className="
                  px-3
                  py-1
                  rounded-full
                  bg-green-500/20
                  text-green-400
                  text-sm
                  font-semibold
                ">
                  {agent.status}
                </span>

              </div>

            </div>

          );

        })}

      </div>

    </div>

  );

}

export default AgentMonitor;