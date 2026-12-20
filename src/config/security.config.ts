import { registerAs } from '@nestjs/config';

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
  jwtAccessSecret:
    process.env.JWT_ACCESS_SECRET ?? 'dev-only-change-in-production-access-secret-key',
  jwtAccessExpiresIn: process.env.JWT_ACCESS_EXPIRES_IN ?? '15m',
  jwtRefreshSecret:
    process.env.JWT_REFRESH_SECRET ?? 'dev-only-change-in-production-refresh-secret-key',
  jwtRefreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN ?? '7d',
  bcryptRounds: Number(process.env.BCRYPT_ROUNDS ?? 12),
  maxFailedLoginAttempts: Number(process.env.MAX_FAILED_LOGIN_ATTEMPTS ?? 5),
  lockoutDurationMinutes: Number(process.env.LOCKOUT_DURATION_MINUTES ?? 15),
}));
