import { globalConfig } from '@ragflux/config';
import { z } from 'zod';
import { resolveStorageOptions } from './storage-options.js';

const optionalText = z.string().optional().default('');

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(globalConfig.development.ports.api),
  RELAY_PORT: z.coerce.number().int().positive().default(globalConfig.development.ports.relay),
  WORKER_PORT: z.coerce.number().int().positive().default(globalConfig.development.ports.worker),
  DB_HOST: z.string().default('localhost'),
  DB_PORT: z.coerce.number().int().positive().default(5432),
  DB_USER: z.string().min(1, '请设置 DB_USER'),
  DB_PASSWORD: z.string().default(''),
  DB_DATABASE: z.string().min(1, '请设置 DB_DATABASE'),
  STORAGE_PROVIDER: z.enum(['r2', 'minio']).default('r2'),
  R2_REGION: optionalText,
  R2_ENDPOINT: optionalText,
  R2_ACCESS_KEY_ID: optionalText,
  R2_SECRET_ACCESS_KEY: optionalText,
  R2_BUCKET_NAME: optionalText,
  R2_PUBLIC_BASE_URL: optionalText,
  MINIO_REGION: optionalText,
  MINIO_ENDPOINT: optionalText,
  MINIO_ACCESS_KEY: optionalText,
  MINIO_SECRET_KEY: optionalText,
  MINIO_BUCKET: optionalText,
  MINIO_PUBLIC_BASE_URL: optionalText,
  JWT_SECRET: z.string().min(1, '请设置 JWT_SECRET'),
  RESEND_API_KEY: z.string().min(1, '请设置 RESEND_API_KEY'),
  RESEND_FROM_EMAIL: z.string().email('请设置有效的 RESEND_FROM_EMAIL'),
  REDIS_HOST: z.string().default('localhost'),
  REDIS_PORT: z.coerce.number().int().positive().default(6379),
  REDIS_PASSWORD: z.string().default(''),
  REDIS_DB: z.coerce.number().int().min(0).default(0),
  RABBITMQ_URL: z.string().min(1).default('amqp://127.0.0.1:5672'),
});

export function loadAppConfig() {
  const parsed = envSchema.safeParse(process.env);

  if (!parsed.success) {
    const details = parsed.error.issues.map((issue) => `  - ${issue.path.join('.')}: ${issue.message}`).join('\n');
    throw new Error(`\n环境变量配置无效：\n${details}`);
  }

  const env = parsed.data;
  const isProduction = env.NODE_ENV === 'production';
  const corsOrigins = isProduction ? [globalConfig.production.urls.web] : [];

  let storage;
  try {
    storage = resolveStorageOptions(env);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    throw new Error(`\n环境变量配置无效：\n  - storage: ${message}`);
  }

  return {
    environment: env.NODE_ENV,
    isProduction,
    server: {
      port: env.PORT,
      relayPort: env.RELAY_PORT,
      workerPort: env.WORKER_PORT,
    },
    cors: { origins: corsOrigins },
    database: {
      host: env.DB_HOST,
      port: env.DB_PORT,
      user: env.DB_USER,
      password: env.DB_PASSWORD,
      database: env.DB_DATABASE,
    },
    storage,
    auth: {
      secret: env.JWT_SECRET,
      expiresIn: { access: '15m' as const, refresh: '7d' as const },
    },
    mail: {
      resend: {
        apiKey: env.RESEND_API_KEY,
        from: env.RESEND_FROM_EMAIL,
      },
    },
    redis: {
      host: env.REDIS_HOST,
      port: env.REDIS_PORT,
      password: env.REDIS_PASSWORD,
      db: env.REDIS_DB,
    },
    queue: {
      url: env.RABBITMQ_URL,
    },
  };
}

export type AppConfig = ReturnType<typeof loadAppConfig>;
