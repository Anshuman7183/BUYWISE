import { describe, expect, it, vi } from "vitest";
import { getMockRecommendation } from "./mockRecommendationService";

describe("mock recommendation service", () => {
  it("loads and validates canonical mock data after a short delay", async () => {
    vi.useFakeTimers();
    const request = getMockRecommendation("  laptop for coding  ");
    await vi.advanceTimersByTimeAsync(650);
    const response = await request;

    expect(response.query).toBe("laptop for coding");
    expect(response.products.length).toBeGreaterThanOrEqual(3);
    expect(response.products.every((product) => product.imageUrl === null)).toBe(true);
    vi.useRealTimers();
  });

  it("can be cancelled", async () => {
    vi.useFakeTimers();
    const controller = new AbortController();
    const request = getMockRecommendation("laptop", controller.signal);
    controller.abort();
    await expect(request).rejects.toMatchObject({ name: "AbortError" });
    vi.useRealTimers();
  });
});
