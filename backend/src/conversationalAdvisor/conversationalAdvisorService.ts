import { LLMProviderError } from "../llm/errors";
import { MockAdvisorProvider } from "./providers/mockAdvisorProvider";
import { validateGroundedAdvisorReply } from "./schemas";
import type { ConversationalAdvisorContext, ConversationalAdvisorProvider, ConversationalAdvisorReply, ConversationalAdvisorServiceResult } from "./types";

const isCancelled = (error: unknown) => error instanceof LLMProviderError && error.code === "LLM_REQUEST_FAILED" && /cancel/i.test(error.message);

export class ConversationalAdvisorService {
  constructor(private readonly primary: ConversationalAdvisorProvider, private readonly fallback: ConversationalAdvisorProvider = new MockAdvisorProvider(), private readonly now: () => number = Date.now) {}
  async answer(context: ConversationalAdvisorContext, userMessage: string, options: { signal?: AbortSignal } = {}): Promise<ConversationalAdvisorServiceResult> {
    const started = this.now();
    const message = userMessage.trim().slice(0, 800);
    if (!message) return { reply: null, provider: this.primary.name, fallbackUsed: false, warning: "A follow-up question is required.", durationMs: this.now() - started };
    try {
      const reply = validateGroundedAdvisorReply(await this.primary.generateReply(context, message, options), context);
      return { reply, provider: this.primary.name, fallbackUsed: false, warning: null, durationMs: this.now() - started };
    } catch (error) {
      if (options.signal?.aborted || isCancelled(error)) throw error;
      try {
        const reply = validateGroundedAdvisorReply(await this.fallback.generateReply(context, message, options), context);
        return { reply, provider: this.fallback.name, fallbackUsed: true, warning: "The selected advisor was unavailable; a local grounded response was used.", durationMs: this.now() - started };
      } catch (fallbackError) {
        if (options.signal?.aborted || isCancelled(fallbackError)) throw fallbackError;
        return { reply: null, provider: this.primary.name, fallbackUsed: true, warning: "A grounded advisor response was unavailable.", durationMs: this.now() - started };
      }
    }
  }
}
