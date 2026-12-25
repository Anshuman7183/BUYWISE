interface Props {
  currentStep: number;
}

function AIThinking({
  currentStep,
}: Props) {

  const steps = [
    "Supervisor Agent",
    "Amazon Agent",
    "Flipkart Agent",
    "Review Agent",
    "Ranking Agent",
    "Recommendation Agent",
  ];

  return (

    <div className="bg-gray-900/60 backdrop-blur-lg border border-gray-700 rounded-3xl p-6 shadow-xl">

      <h2 className="text-xl font-bold mb-5">
        AI Thinking Process
      </h2>

      <div className="space-y-4">

        {steps.map((step, index) => {

          let color =
            "bg-gray-500";

          let status =
            "Waiting";

          if (
            index < currentStep
          ) {

            color =
              "bg-green-500";

            status =
              "Completed";

          }

          else if (
            index === currentStep
          ) {

            color =
              "bg-yellow-400 animate-pulse";

            status =
              "Running";

          }

          return (

            <div
              key={step}
              className="
                flex
                items-center
                justify-between
                bg-gray-800/60
                rounded-2xl
                px-4
                py-3
                border
                border-gray-700
              "
            >

              <div className="flex items-center gap-3">

                <div
                  className={`
                    w-3
                    h-3
                    rounded-full
                    ${color}
                  `}
                />

                <span className="font-medium">
                  {step}
                </span>

              </div>

              <span
                className={`
                  text-sm
                  ${
                    index < currentStep
                      ? "text-green-400"
                      : index === currentStep
                      ? "text-yellow-400"
                      : "text-gray-500"
                  }
                `}
              >
                {status}
              </span>

            </div>

          );

        })}

      </div>

    </div>

  );

}

export default AIThinking;