export interface Product {

  /*
  Basic information
  */
  id: number;

  name: string;

  source: string;

  price: number;

  rating: number;

  reviewCount: number;

  image: string;

  buyUrl?: string;

  /*
  ReviewAgent output
  */
  reviewSummary?: string;

  sentimentScore?: number;

  /*
  RecommendationAgent output
  */
  aiRecommendation?: string;

  aiScore?: number;

  /*
  RankingAgent output
  */
  finalScore?: number;

  /*
  ProductAdvisorAgent output
  */
  aiReason?: string;

}