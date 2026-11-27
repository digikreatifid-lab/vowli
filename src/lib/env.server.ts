import "server-only";
import { z } from "zod";

const serverEnvSchema = z.object({
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(20),
  R2_ACCOUNT_ID: z.string().optional(),
  R2_ENDPOINT: z.string().url().optional(),
  R2_ACCESS_KEY_ID: z.string().min(1).optional(),
  R2_SECRET_ACCESS_KEY: z.string().min(1).optional(),
  R2_BUCKET_NAME: z.string().default("vowli-media"),
  PAYMENT_PROVIDER: z.enum(["midtrans", "doku", "mock"]).default("midtrans"),
  PAYMENT_IS_PRODUCTION: z
    .enum(["true", "false"])
    .default("false")
    .transform((v) => v === "true"),
  PAYMENT_ALLOW_MOCK: z
    .enum(["true", "false"])
    .default("false")
    .transform((v) => v === "true"),
  PAYMENT_SERVER_KEY: z.string().optional(),
  CRON_SECRET: z.string().min(16).optional(),
});

export type ServerEnv = z.infer<typeof serverEnvSchema>;

export function getServerEnv(): ServerEnv {
  return serverEnvSchema.parse({
    SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY,
    R2_ACCOUNT_ID: process.env.R2_ACCOUNT_ID,
    R2_ENDPOINT: process.env.R2_ENDPOINT,
    R2_ACCESS_KEY_ID: process.env.R2_ACCESS_KEY_ID,
    R2_SECRET_ACCESS_KEY: process.env.R2_SECRET_ACCESS_KEY,
    R2_BUCKET_NAME: process.env.R2_BUCKET_NAME,
    PAYMENT_PROVIDER: process.env.PAYMENT_PROVIDER,
    PAYMENT_IS_PRODUCTION: process.env.PAYMENT_IS_PRODUCTION,
    PAYMENT_ALLOW_MOCK: process.env.PAYMENT_ALLOW_MOCK,
    PAYMENT_SERVER_KEY: process.env.PAYMENT_SERVER_KEY,
    CRON_SECRET: process.env.CRON_SECRET,
  });
}
