import { z } from "zod";
import { KnowledgeChunkEmbeddingSchema } from "./schemas";

export const KnowledgeEmbeddingIdentitySchema = z.object({ provider: z.string().trim().min(1).max(40), model: z.string().trim().min(1).max(100), dimensions: z.number().int().min(32).max(2048), implementationVersion: z.string().trim().min(1).max(40), purposeConfiguration: z.string().trim().min(1).max(80).optional() }).strict();
export { KnowledgeChunkEmbeddingSchema };
