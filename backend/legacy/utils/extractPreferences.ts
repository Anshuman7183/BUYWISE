export function extractPreferences(
  query: string
) {

  let category =
    "";

  let budget =
    0;

  if (

    query
      .toLowerCase()
      .includes(
        "laptop"
      )

  ) {

    category =
      "laptop";

  }

  if (

    query
      .toLowerCase()
      .includes(
        "mobile"
      )

  ) {

    category =
      "mobile";

  }

  const budgetMatch =

    query.match(
      /\d+/g
    );

  if (

    budgetMatch

  ) {

    budget =
      Number(
        budgetMatch[0]
      );

  }

  return {

    category,

    budget

  };

}