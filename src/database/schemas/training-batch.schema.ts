import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type TrainingBatchDocument = HydratedDocument<TrainingBatch>;

export enum TrainingMode {
  CLASSROOM = 'CLASSROOM',
  PRACTICAL_LAB = 'PRACTICAL_LAB',
  HYBRID = 'HYBRID',
}

export enum TrainingBatchStatus {
  UPCOMING = 'UPCOMING',
  OPEN = 'OPEN',
  FULL = 'FULL',
  IN_PROGRESS = 'IN_PROGRESS',
  COMPLETED = 'COMPLETED',
  CANCELLED = 'CANCELLED',
}

@Schema({ collection: 'training_batches', timestamps: true })
export class TrainingBatch {
  @Prop({ required: true, trim: true, uppercase: true, maxlength: 40 })
  batchCode!: string;

  @Prop({ type: Types.ObjectId, ref: 'TrainingCourse', required: true })
  courseId!: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Location' })
  locationId?: Types.ObjectId;

  @Prop({ required: true, trim: true, maxlength: 160 })
  locationName!: string;

  @Prop({ type: Date, required: true })
  startDate!: Date;

  @Prop({ type: Date, required: true })
  endDate!: Date;

  @Prop({ type: String, enum: TrainingMode, default: TrainingMode.CLASSROOM })
  mode!: TrainingMode;

  @Prop({ type: Number, required: true, min: 1 })
  capacity!: number;

  @Prop({ type: Number, default: 0, min: 0 })
  enrolledCount!: number;

  @Prop({ type: String, enum: TrainingBatchStatus, default: TrainingBatchStatus.OPEN })
  status!: TrainingBatchStatus;

  @Prop({ type: Types.ObjectId, ref: 'TeamMember' })
  instructorId?: Types.ObjectId;

  @Prop({ type: Boolean, default: true })
  isPublished!: boolean;
}

export const TrainingBatchSchema = SchemaFactory.createForClass(TrainingBatch);

TrainingBatchSchema.index({ batchCode: 1 }, { unique: true });
TrainingBatchSchema.index({ courseId: 1, status: 1, startDate: 1 });
