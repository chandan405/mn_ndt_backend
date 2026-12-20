import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Logger, Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import { Job } from 'bullmq';
import { appConfig } from '../config/app.config';
import { databaseConfig } from '../config/database.config';
import { validateEnv } from '../config/env.validation';
import { integrationsConfig } from '../config/integrations.config';
import { EmailModule } from '../integrations/email/email.module';
import { EmailService } from '../integrations/email/email.service';

export const EMAIL_QUEUE_NAME = 'malla-ndt-emails';

export interface EmailJobPayload {
  to: string;
  subject: string;
  html: string;
  templateName: string;
  metadata?: Record<string, unknown>;
}

@Processor(EMAIL_QUEUE_NAME)
export class EmailQueueProcessor extends WorkerHost {
  private readonly logger = new Logger(EmailQueueProcessor.name);

  constructor(private readonly emailService: EmailService) {
    super();
  }

  async process(job: Job<EmailJobPayload>): Promise<void> {
    this.logger.log(`Processing email job ${job.id} (${job.data.templateName})`);
    await this.emailService.sendEmail(job.data);
  }
}

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      load: [appConfig, databaseConfig, integrationsConfig],
      validate: validateEnv,
    }),
    MongooseModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        uri: configService.get<string>('database.uri'),
        dbName: configService.get<string>('database.dbName'),
      }),
    }),
    BullModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        connection: {
          host: configService.get<string>('integrations.redisHost', 'localhost'),
          port: configService.get<number>('integrations.redisPort', 6379),
          password: configService.get<string>('integrations.redisPassword'),
        },
      }),
    }),
    BullModule.registerQueue({ name: EMAIL_QUEUE_NAME }),
    EmailModule,
  ],
  providers: [EmailQueueProcessor],
})
export class WorkerModule {}
