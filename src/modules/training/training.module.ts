import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import {
  TrainingBatch,
  TrainingBatchSchema,
  TrainingCourse,
  TrainingCourseSchema,
  TrainingDocument,
  TrainingDocumentSchema,
  TrainingRegistration,
  TrainingRegistrationSchema,
} from '../../database/schemas';
import { NotificationsModule } from '../notifications/notifications.module';
import { TrainingController } from './training.controller';
import { TrainingService } from './training.service';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: TrainingCourse.name, schema: TrainingCourseSchema },
      { name: TrainingBatch.name, schema: TrainingBatchSchema },
      { name: TrainingRegistration.name, schema: TrainingRegistrationSchema },
      { name: TrainingDocument.name, schema: TrainingDocumentSchema },
    ]),
    NotificationsModule,
  ],
  controllers: [TrainingController],
  providers: [TrainingService],
  exports: [TrainingService],
})
export class TrainingModule {}
