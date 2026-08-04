export function formatProductPrice(price: number | null) {
  return price === null ? "Price unavailable" : `₹${price.toLocaleString("en-IN")}`;
}
