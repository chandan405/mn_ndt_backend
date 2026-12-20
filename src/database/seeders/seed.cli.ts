import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from '../../app.module';
import { SeederService } from './seeder.service';

async function runCliSeed(): Promise<void> {
  const logger = new Logger('SeedCLI');
  const app = await NestFactory.createApplicationContext(AppModule);
  try {
    const seeder = app.get(SeederService);
    const seedAdminUser =
      process.env.NODE_ENV !== 'production' || process.env.SEED_ADMIN === 'true';
    await seeder.runSeed({ seedAdminUser });
    logger.log('Database seeding finished successfully.');
  } finally {
    await app.close();
  }
}

void runCliSeed();
