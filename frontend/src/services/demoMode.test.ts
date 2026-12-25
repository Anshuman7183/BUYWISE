import { describe, expect, it } from "vitest";
import catalogue from "@buywise/contracts/fixtures/sample-products.json";
import { getMockRecommendation } from "./mockRecommendationService";

describe("running without the server", () => {
  it("uses the shared sample catalogue, inside the budget, with nothing invented", async () => {
    const response = await getMockRecommendation("mixer grinder under 3000");
    const samples = new Set(catalogue.categories.find((category) => category.id === "mixer")!.products.map((product) => product.title));
    expect(response.products.length).toBeGreaterThan(0);
    expect(response.products.every((product) => samples.has(product.title) && product.price! <= 3000 && product.rating === null && product.originalPrice === null)).toBe(true);
    expect(response.requirements).toMatchObject({ intendedUses: [], priorities: [], constraints: [] });
    expect(response.explanation).toBeNull();
  });
  it("takes the last product named", async () => {
    expect((await getMockRecommendation("laptop backpack")).requirements.category).toBe("backpack");
  });
  it("offers what is covered when the request isn't", async () => {
    const response = await getMockRecommendation("guitar for beginners");
    expect(response.products).toEqual([]);
    expect(response.demoExamples).toHaveLength(catalogue.categories.length);
  });
});
