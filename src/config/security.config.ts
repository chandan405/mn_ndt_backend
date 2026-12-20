import { Logger } from '@nestjs/common';
import { registerAs } from '@nestjs/config';
import { randomBytes } from 'crypto';

const securityLogger = new Logger('SecurityConfig');

export function isWeakOrUnsetJwtSecret(value?: string): boolean {
  if (!value) {
    return true;
  }
  const trimmed = value.trim();
  return trimmed.length < 32 || trimmed.startsWith('CHANGE_ME') || trimmed.startsWith('dev-only');
}

export function resolveOrGenerateJwtSecret(
  envKey: 'JWT_ACCESS_SECRET' | 'JWT_REFRESH_SECRET',
  explicitValue?: string,
): string {
  const candidate = explicitValue ?? process.env[envKey];
  if (!isWeakOrUnsetJwtSecret(candidate)) {
    const normalized = candidate!.trim();
    process.env[envKey] = normalized;
    return normalized;
  }

  const generated = randomBytes(48).toString('hex');
  process.env[envKey] = generated;
  securityLogger.warn(
    `${envKey} was not configured with a strong 32+ character secret; dynamically generated a runtime secret.`,
  );
  return generated;
}

export interface SecurityConfig {
  jwtAccessSecret: string;
  jwtAccessExpiresIn: string;
  jwtRefreshSecret: string;
  jwtRefreshExpiresIn: string;
  bcryptRounds: number;
  maxFailedLoginAttempts: number;
  lockoutDurationMinutes: number;
}

export const securityConfig = registerAs('security', (): SecurityConfig => ({
  jwtAccessSecret: resolveOrGenerateJwtSecret('JWT_ACCESS_SECRET'),
  jwtAccessExpiresIn: process.env.JWT_ACCESS_EXPIRES_IN ?? '15m',
  jwtRefreshSecret: resolveOrGenerateJwtSecret('JWT_REFRESH_SECRET'),
  jwtRefreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN ?? '7d',
  bcryptRounds: Number(process.env.BCRYPT_ROUNDS ?? 12),
  maxFailedLoginAttempts: Number(process.env.MAX_FAILED_LOGIN_ATTEMPTS ?? 5),
  lockoutDurationMinutes: Number(process.env.LOCKOUT_DURATION_MINUTES ?? 15),
}));
