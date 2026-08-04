import { z } from "zod";

const RequiredString = z.string().trim().min(1);

export const ApiErrorSchema = z.object({
  error: z.object({
    code: RequiredString,
    message: RequiredString,
    requestId: RequiredString.nullable(),
    details: z.unknown().nullable()
  })
});

export type ApiError = z.infer<typeof ApiErrorSchema>;
