import type { Product } from "@buywise/contracts";

export function calculateCompleteness(product: Pick<Product, "title" | "merchant" | "productUrl" | "price" | "originalPrice" | "rating" | "reviewCount" | "imageUrl" | "category" | "availability" | "specifications">): number {
  const present = [product.title, product.merchant, product.productUrl, product.price, product.originalPrice, product.rating, product.reviewCount, product.imageUrl, product.category, product.availability, Object.keys(product.specifications).length ? true : null].filter((value) => value !== null).length;
  return Number((present / 11).toFixed(2));
}
