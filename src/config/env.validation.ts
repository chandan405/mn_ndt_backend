import { plainToInstance, Type } from 'class-transformer';
import {
  IsBoolean,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Max,
  Min,
  validateSync,
} from 'class-validator';
import { parseCorsOrigins, PRODUCTION_FRONTEND_URLS } from './app.config';
import { resolveOrGenerateJwtSecret } from './security.config';

export enum NodeEnvironment {
  Development = 'development',
  Staging = 'staging',
  Production = 'production',
  Test = 'test',
}

export class EnvironmentVariables {
  @IsEnum(NodeEnvironment)
  NODE_ENV: NodeEnvironment = NodeEnvironment.Development;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(65535)
  PORT = 3000;

  @IsString()
  @IsNotEmpty()
  APP_NAME = 'Malla NDT API';

  @IsString()
  @IsNotEmpty()
  API_PREFIX = 'api';

  @IsString()
  @IsNotEmpty()
  API_VERSION = '1';

  @IsString()
  @IsOptional()
  CORS_ORIGINS = `http://localhost:4200,${PRODUCTION_FRONTEND_URLS.join(',')}`;

  @IsString()
  @IsNotEmpty()
  MONGODB_URI = 'mongodb://localhost:27017/malla_ndt_production';

  @IsString()
  @IsNotEmpty()
  MONGODB_DB_NAME = 'malla_ndt_production';

  @Type(() => Number)
  @IsInt()
  @Min(1000)
  THROTTLE_TTL_MS = 60000;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  THROTTLE_LIMIT = 100;

  @IsOptional()
  @IsBoolean()
  @Type(() => Boolean)
  SWAGGER_ENABLED?: boolean;

  @IsOptional()
  @IsString()
  JWT_ACCESS_SECRET?: string;

  @IsOptional()
  @IsString()
  JWT_REFRESH_SECRET?: string;

  @IsOptional()
  @IsString()
  REDIS_HOST?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  REDIS_PORT?: number;

  @IsOptional()
  @IsBoolean()
  @Type(() => Boolean)
  REDIS_ENABLED?: boolean;

  @IsOptional()
  @IsString()
  STORAGE_PROVIDER?: string;

  @IsOptional()
  @IsString()
  CLOUDINARY_CLOUD_NAME?: string;

  @IsOptional()
  @IsString()
  CLOUDINARY_API_KEY?: string;

  @IsOptional()
  @IsString()
  CLOUDINARY_API_SECRET?: string;
}

export function validateEnv(config: Record<string, unknown>): EnvironmentVariables {
  const validatedConfig = plainToInstance(EnvironmentVariables, config, {
    enableImplicitConversion: true,
  });
  const errors = validateSync(validatedConfig, {
    skipMissingProperties: false,
  });

  if (errors.length > 0) {
    const formatted = errors
      .map((err) => `${err.property}: ${Object.values(err.constraints ?? {}).join(', ')}`)
      .join('; ');
    throw new Error(`Environment validation failed: ${formatted}`);
  }

  validatedConfig.JWT_ACCESS_SECRET = resolveOrGenerateJwtSecret(
    'JWT_ACCESS_SECRET',
    validatedConfig.JWT_ACCESS_SECRET,
  );
  validatedConfig.JWT_REFRESH_SECRET = resolveOrGenerateJwtSecret(
    'JWT_REFRESH_SECRET',
    validatedConfig.JWT_REFRESH_SECRET,
  );

  const resolvedOrigins = parseCorsOrigins(validatedConfig.CORS_ORIGINS);
  validatedConfig.CORS_ORIGINS = resolvedOrigins.join(',');
  process.env.CORS_ORIGINS = validatedConfig.CORS_ORIGINS;

  return validatedConfig;
}
