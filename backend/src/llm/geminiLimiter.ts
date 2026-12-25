/** Keeps all Gemini calls from this server, whoever asks, under the free tier's 15 a minute. */
export const GEMINI_CALLS_PER_MINUTE = 14;

export function createMinuteLimiter(limit: number = GEMINI_CALLS_PER_MINUTE, now: () => number = Date.now) {
  let calls: number[] = [];
  return (): boolean => {
    const since = now() - 60_000;
    calls = calls.filter((at) => at > since);
    if (calls.length >= limit) return false;
    calls.push(now());
    return true;
  };
}

export const takeGeminiCall = createMinuteLimiter();
