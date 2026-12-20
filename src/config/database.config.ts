import { registerAs } from '@nestjs/config';

export interface DatabaseConfig {
  uri: string;
  dbName: string;
}

export const databaseConfig = registerAs('database', (): DatabaseConfig => ({
  uri: process.env.MONGODB_URI ?? 'mongodb://localhost:27017/malla_ndt_production',
  dbName: process.env.MONGODB_DB_NAME ?? 'malla_ndt_production',
}));
