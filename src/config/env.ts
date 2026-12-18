import "dotenv/config";
import { z } from "zod";

const envSchema = z.object({
  NODE_ENV: z
    .enum(["development", "test", "production"])
    .default("development"),

  PORT: z.coerce
    .number()
    .int()
    .positive()
    .max(65535)
    .default(3000),

  DATABASE_URL: z.string().min(1),

  CLIENT_ORIGIN: z
    .string()
    .url()
    .default("http://localhost:5173"),

  LOG_LEVEL: z
    .enum([
      "fatal",
      "error",
      "warn",
      "info",
      "debug",
      "trace",
      "silent"
    ])
    .default("info"),

  JWT_ACCESS_SECRET: z.string().min(43),

  JWT_ISSUER: z.url().default("http://localhost:3000"),

  JWT_AUDIENCE: z.string().min(1).default("auth-backend-client"),

  ACCESS_TOKEN_TTL_SECONDS: z.coerce
    .number()
    .int()
    .positive()
    .max(86400)
    .default(86400),

  REFRESH_TOKEN_TTL_DAYS: z.coerce
    .number()
    .int()
    .positive()
    .max(90)
    .default(30),
});

export const env = envSchema.parse(process.env);