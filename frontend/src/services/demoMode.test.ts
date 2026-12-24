import { describe, expect, it } from "vitest";
import { getMockRecommendation } from "./mockRecommendationService";

describe("demo mode", () => {
  it("returns no laptops for a request the demo data cannot answer", async () => {
    const response = await getMockRecommendation("Which mixer grinder should I buy under 3000");
    expect(response.products).toEqual([]);
    expect(response.warnings.join(" ")).toMatch(/demo data/i);
  });
  it("keeps demo products inside the budget", async () => {
    const response = await getMockRecommendation("laptop under 60000");
    expect(response.products.every((product) => product.price !== null && product.price <= 60000)).toBe(true);
  });
});
