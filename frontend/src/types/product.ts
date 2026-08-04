export interface Product {

  id: string | number;

  name: string;

  source: string;

  price: number | null;

  rating: number | null;

  reviewCount: number | null;

  image?: string;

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
