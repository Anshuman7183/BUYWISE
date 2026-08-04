import fixture from "@buywise/contracts/fixtures/recommendation-success.json";
import {
  RecommendationRequestSchema,
  RecommendationResponseSchema,
  type RecommendationResponse
} from "@buywise/contracts";

const MOCK_DELAY_MS = 650;

function waitForMockDelay(signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    const timer = globalThis.setTimeout(resolve, MOCK_DELAY_MS);
    const cancel = () => {
      globalThis.clearTimeout(timer);
      reject(new DOMException("Mock recommendation request cancelled", "AbortError"));
    };

    if (signal?.aborted) {
      cancel();
      return;
    }

    signal?.addEventListener("abort", cancel, { once: true });
  });
}

export async function getMockRecommendation(
  query: string,
  signal?: AbortSignal
): Promise<RecommendationResponse> {
  const parsedRequest = RecommendationRequestSchema.parse({ query });
  await waitForMockDelay(signal);

  return RecommendationResponseSchema.parse({
    ...fixture,
    query: parsedRequest.query,
    requestId: `mock-${fixture.requestId}`
  });
}
