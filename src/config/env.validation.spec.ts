import { parseCorsOrigins, PRODUCTION_FRONTEND_URL } from './app.config';
import { NodeEnvironment, validateEnv } from './env.validation';
import { resolveOrGenerateJwtSecret } from './security.config';

describe('Environment & Security Configuration', () => {
  const originalEnv = { ...process.env };

  afterEach(() => {
    process.env = { ...originalEnv };
  });

  it('normalizes trailing slashes and includes production Vercel URL in CORS origins', () => {
    expect(parseCorsOrigins('https://mnndtfrontend.vercel.app/')).toEqual([
      PRODUCTION_FRONTEND_URL,
    ]);
    expect(parseCorsOrigins('http://localhost:4200/')).toEqual([
      'http://localhost:4200',
      PRODUCTION_FRONTEND_URL,
    ]);
  });

  it('dynamically generates strong JWT secrets in production when missing or placeholders', () => {
    delete process.env.JWT_ACCESS_SECRET;
    delete process.env.JWT_REFRESH_SECRET;

    const validated = validateEnv({
      NODE_ENV: NodeEnvironment.Production,
      MONGODB_URI: 'mongodb+srv://example.mongodb.net/malla_ndt_production',
      JWT_ACCESS_SECRET: 'CHANGE_ME_PROD_ACCESS_SECRET',
      JWT_REFRESH_SECRET: '',
    });

    expect(validated.JWT_ACCESS_SECRET).toMatch(/^[a-f0-9]{96}$/);
    expect(validated.JWT_REFRESH_SECRET).toMatch(/^[a-f0-9]{96}$/);
    expect(validated.JWT_ACCESS_SECRET).not.toEqual(validated.JWT_REFRESH_SECRET);
    expect(validated.CORS_ORIGINS).toContain(PRODUCTION_FRONTEND_URL);
  });

  it('preserves explicit strong 32+ character secrets without regenerating', () => {
    const explicitSecret = 'a-very-strong-explicit-jwt-secret-key-at-least-32-chars';
    expect(resolveOrGenerateJwtSecret('JWT_ACCESS_SECRET', explicitSecret)).toBe(explicitSecret);
  });
});
