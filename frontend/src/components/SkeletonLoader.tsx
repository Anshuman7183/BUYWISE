function SkeletonLoader() {

  return (

    <div
      className="
        grid
        grid-cols-1
        md:grid-cols-2
        xl:grid-cols-3
        gap-8
        mt-12
      "
    >

      {

        Array.from({
          length: 6
        }).map(

          (
            _,
            index
          ) => (

            <div

              key={index}

              className="
                rounded-3xl
                overflow-hidden
                border
                border-gray-700
                bg-gray-900/60
                backdrop-blur-xl
                shadow-xl
                animate-pulse
              "

            >

              {/* Image */}

              <div className="h-60 bg-gray-800" />

              {/* Content */}

              <div className="p-6">

                {/* Title */}

                <div className="h-7 bg-gray-800 rounded-xl w-3/4" />

                {/* Source */}

                <div className="mt-4 h-4 bg-gray-800 rounded-xl w-1/3" />

                {/* Description */}

                <div className="mt-6 space-y-3">

                  <div className="h-4 bg-gray-800 rounded-xl" />

                  <div className="h-4 bg-gray-800 rounded-xl w-5/6" />

                  <div className="h-4 bg-gray-800 rounded-xl w-4/6" />

                </div>

                {/* AI Score */}

                <div className="mt-8">

                  <div className="h-3 bg-gray-800 rounded-full" />

                </div>

                {/* Price */}

                <div className="mt-8 h-8 bg-gray-800 rounded-xl w-1/2" />

                {/* Buttons */}

                <div className="mt-8 flex gap-3">

                  <div className="h-12 flex-1 bg-gray-800 rounded-2xl" />

                  <div className="h-12 flex-1 bg-gray-800 rounded-2xl" />

                </div>

              </div>

            </div>

          )

        )

      }

    </div>

  );

}

export default SkeletonLoader;