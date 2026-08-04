import type { Product } from "@buywise/contracts";

export function toggleComparisonSelection(current: Product[], product: Product, limit = 4): Product[] {
  if (current.some((item) => item.id === product.id)) {
    return current.filter((item) => item.id !== product.id);
  }
  return current.length < limit ? [...current, product] : current;
}
