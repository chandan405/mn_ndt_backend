import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import {
  Enquiry,
  EnquiryActivity,
  EnquiryActivitySchema,
  EnquirySchema,
} from '../../database/schemas';
import { NotificationsModule } from '../notifications/notifications.module';
import { EnquiriesController } from './enquiries.controller';
import { EnquiriesService } from './enquiries.service';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Enquiry.name, schema: EnquirySchema },
      { name: EnquiryActivity.name, schema: EnquiryActivitySchema },
    ]),
    NotificationsModule,
  ],
  controllers: [EnquiriesController],
  providers: [EnquiriesService],
  exports: [EnquiriesService],
})
export class EnquiriesModule {}
