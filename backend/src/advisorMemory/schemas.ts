import { z } from "zod";
export const StoredHistoryMessageSchema = z.object({ role: z.enum(["user", "assistant"]), content: z.string().trim().min(1).max(800) }).strict();

export const AdvisorSessionRecordSchema = z.object({
  version: z.literal(1),
  sessionId: z.string().uuid(),
  contextFingerprint: z.string().regex(/^[a-f0-9]{64}$/),
  history: z.array(StoredHistoryMessageSchema).max(6),
  createdAt: z.string().datetime({ offset: true }),
  updatedAt: z.string().datetime({ offset: true })
}).strict();

export type AdvisorSessionRecordInput = z.infer<typeof AdvisorSessionRecordSchema>;
