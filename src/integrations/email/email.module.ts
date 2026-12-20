import { Global, Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { EmailLog, EmailLogSchema } from '../../database/schemas';
import { EmailService } from './email.service';

@Global()
@Module({
  imports: [MongooseModule.forFeature([{ name: EmailLog.name, schema: EmailLogSchema }])],
  providers: [EmailService],
  exports: [EmailService],
})
export class EmailModule {}
