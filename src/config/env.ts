import { z } from 'zod';
import dotenv from 'dotenv';

dotenv.config();

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().default(3000),
  APP_URL: z.string().default('http://localhost:3000'),
  DATABASE_URL: z.string().default('postgresql://postgres:postgres@localhost:5432/web_appsec_lab?schema=public'),
  SESSION_SECRET: z.string().min(16).default('development_insecure_session_secret_change_in_prod'),
  SESSION_MAX_AGE_MS: z.coerce.number().default(86400000), // 24 hours
  CSRF_SECRET: z.string().min(16).default('development_insecure_csrf_secret_change_in_prod'),
  CORS_ORIGIN: z.string().default('http://localhost:3000'),
  UPLOAD_DIR: z.string().default('./uploads'),
  ALLOW_IN_MEMORY_DB: z.preprocess(
    (val) => val === 'true' || val === true || val === undefined,
    z.boolean()
  ).default(true),
  REQUIRE_POSTGRES: z.preprocess(
    (val) => val === 'true' || val === true,
    z.boolean()
  ).default(false),
  SECURITY_ENGINE_ALLOW_PRIVATE_RANGES_FOR_LAB: z.preprocess(
    (val) => val === 'true' || val === true,
    z.boolean()
  ).default(false),
  SECURITY_ENGINE_TIMEOUT_MS: z.coerce.number().default(5000),
  SECURITY_ENGINE_MAX_RESPONSE_BYTES: z.coerce.number().default(1048576), // 1MB
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('[Config Error] Invalid environment configuration:');
  console.error(parsed.error.format());
  if (process.env.NODE_ENV === 'production') {
    throw new Error('Invalid environment configuration in production');
  }
}

export const env = parsed.success ? parsed.data : envSchema.parse({});

if (!process.env.DATABASE_URL) {
  process.env.DATABASE_URL = env.DATABASE_URL;
}
