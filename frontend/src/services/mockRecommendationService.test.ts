import { describe, expect, it } from "vitest";
import { getMockRecommendation } from "./mockRecommendationService";

describe("mock recommendation service", () => {
  it("trims the request and returns valid samples", async () => {
    const response = await getMockRecommendation("  laptop for coding  ");
    expect(response.query).toBe("laptop for coding");
    expect(response.products.length).toBeGreaterThanOrEqual(3);
  });
  it("can be cancelled", async () => {
    const controller = new AbortController();
    controller.abort();
    await expect(getMockRecommendation("laptop", controller.signal)).rejects.toMatchObject({ name: "AbortError" });
  });
});
