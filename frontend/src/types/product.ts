export interface Product {

  id: number;

  name: string;

  source: string;

  price: number;

  rating: number;

  reviewCount: number;

  image: string;

  images?: string[];

  buyUrl?: string;

  sentimentScore?: number;

  reviewSummary?: string;

  aiRecommendation?: string;

  aiScore?: number;

  confidence?: number;

  priceDropped?: boolean;

  category?: string;

  brand?: string;

  reason?: string;

  summary?: string;

}