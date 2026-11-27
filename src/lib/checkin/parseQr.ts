import { z } from "zod";

const uuidSchema = z.string().uuid();

export function extractGuestQrUuid(rawPayload: string): string | null {
  const trimmed = rawPayload.trim();
  const stripped = trimmed.toUpperCase().startsWith("VOWLI:")
    ? trimmed.slice(6).trim()
    : trimmed;
  const parsed = uuidSchema.safeParse(stripped);
  return parsed.success ? parsed.data : null;
}
