import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import {
  Role,
  RoleSchema,
  TrainingBatch,
  TrainingBatchSchema,
  TrainingCourse,
  TrainingCourseSchema,
  TrainingDocument,
  TrainingDocumentSchema,
  TrainingRegistration,
  TrainingRegistrationSchema,
  User,
  UserSchema,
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
      { name: User.name, schema: UserSchema },
      { name: Role.name, schema: RoleSchema },
    ]),
    NotificationsModule,
  ],
  controllers: [TrainingController],
  providers: [TrainingService],
  exports: [TrainingService],
})
export class TrainingModule {}
