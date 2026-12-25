import type {
  ProductStateType
}
from "../types/ProductState";

import {
  extractBrand
}
from "../utils/extractBrand";
import {
  getMessages
}
from "../services/chatHistoryService";
import {

  savePreferences,

  getPreferences

}
from "../services/preferenceService";

import {

  extractPreferences

}


from "../utils/extractPreferences";

import { AmazonAgent }
from "../agents/AmazonAgent";

import { FlipkartAgent }
from "../agents/FlipkartAgent";

import { ReviewAgent }
from "../agents/ReviewAgent";

import { RankingAgent }
from "../agents/RankingAgent";

import { RecommendationAgent }
from "../agents/RecommendationAgent";

const amazonAgent =
  new AmazonAgent();

const flipkartAgent =
  new FlipkartAgent();

const reviewAgent =
  new ReviewAgent();

const rankingAgent =
  new RankingAgent();

const recommendationAgent =
  new RecommendationAgent();

export async function amazonNode(
  state: ProductStateType
) {

  console.log(
    "Amazon Node Running..."
  );

  const amazonProducts =
    await amazonAgent.execute(
      state.query
    );

  return {

    amazonProducts

  };

}

export async function flipkartNode(
  state: ProductStateType
) {

  console.log(
    "Flipkart Node Running..."
  );

  const flipkartProducts =
    await flipkartAgent.execute(
      state.query
    );

  return {

    flipkartProducts

  };

}

export async function reviewNode(
  state: ProductStateType
) {

  console.log(
    "Review Node Running..."
  );

  const reviewedProducts =
    await reviewAgent.execute([

      ...state.amazonProducts,

      ...state.flipkartProducts

    ]);

  return {

    reviewedProducts

  };

}

export async function rankingNode(
  state: ProductStateType
) {

  console.log(
    "Ranking Node Running..."
  );

  const rankedProducts =
    await rankingAgent.execute(
      state.reviewedProducts
    );

  return {

    rankedProducts

  };

}

export async function recommendationNode(
  state: ProductStateType
) {

  console.log(
    "Recommendation Node Running..."
  );

  if (

  state.userId

) {

  const {

    category,

    budget

  } = extractPreferences(

    state.query

  );

  const brand =
  extractBrand(
    state.query
  );

await savePreferences(

  state.userId,

  brand,

  category,

  budget,

  state.query

);

}
const preferences =

  state.userId

  ?

  await getPreferences(

    state.userId

  )

  :

  null;
  const history =

  state.userId

  ?

  await getMessages(
    state.userId
  )

  :

  [];
  const finalProducts =

  await recommendationAgent.execute(
    state.query,

    state.rankedProducts,

    preferences,

    history

  );

  return {

    finalProducts

  };

}