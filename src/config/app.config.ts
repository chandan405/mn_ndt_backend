import { registerAs } from '@nestjs/config';

export const PRODUCTION_FRONTEND_URL = 'https://www.mallandt.com';
export const PRODUCTION_FRONTEND_URLS = [
  'https://www.mallandt.com',
  'https://mallandt.com',
  'https://mnndtfrontend.vercel.app',
];
export const DEFAULT_LOCAL_ORIGINS = ['http://localhost:4200', 'http://localhost:4000'];

export function normalizeOrigin(origin: string): string {
  return origin.trim().replace(/\/+$/, '');
}

export function parseCorsOrigins(rawOrigins?: string): string[] {
  const configured = (rawOrigins ?? '').split(',').map(normalizeOrigin).filter(Boolean);

  if (configured.length === 0) {
    return process.env.NODE_ENV === 'production'
      ? [...PRODUCTION_FRONTEND_URLS]
      : [...DEFAULT_LOCAL_ORIGINS, ...PRODUCTION_FRONTEND_URLS];
  }

  return Array.from(new Set([...configured, ...PRODUCTION_FRONTEND_URLS]));
}

export interface AppConfig {
  nodeEnv: string;
  port: number;
  appName: string;
  apiPrefix: string;
  apiVersion: string;
  corsOrigins: string[];
  throttleTtlMs: number;
  throttleLimit: number;
  swaggerEnabled: boolean;
}

export const appConfig = registerAs('app', (): AppConfig => ({
  nodeEnv: process.env.NODE_ENV ?? 'development',
  port: Number(process.env.PORT ?? 3000),
  appName: process.env.APP_NAME ?? 'Malla NDT API',
  apiPrefix: process.env.API_PREFIX ?? 'api',
  apiVersion: process.env.API_VERSION ?? '1',
  corsOrigins: parseCorsOrigins(process.env.CORS_ORIGINS),
  throttleTtlMs: Number(process.env.THROTTLE_TTL_MS ?? 60000),
  throttleLimit: Number(process.env.THROTTLE_LIMIT ?? 100),
  swaggerEnabled:
    process.env.SWAGGER_ENABLED !== undefined
      ? process.env.SWAGGER_ENABLED === 'true'
      : process.env.NODE_ENV !== 'production',
}));
