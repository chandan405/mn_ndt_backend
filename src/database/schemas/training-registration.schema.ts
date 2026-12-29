import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type TrainingRegistrationDocument = HydratedDocument<TrainingRegistration>;

export enum TrainingRegistrationStatus {
  SUBMITTED = 'SUBMITTED',
  UNDER_REVIEW = 'UNDER_REVIEW',
  APPROVED = 'APPROVED',
  CONFIRMED = 'CONFIRMED',
  COMPLETED = 'COMPLETED',
  REJECTED = 'REJECTED',
  CANCELLED = 'CANCELLED',
}

@Schema({ _id: false })
export class RegistrationStatusHistory {
  @Prop({ type: String, enum: TrainingRegistrationStatus, required: true })
  status!: TrainingRegistrationStatus;

  @Prop({ type: Types.ObjectId, ref: 'User' })
  changedBy?: Types.ObjectId;

  @Prop({ trim: true, maxlength: 500 })
  notes?: string;

  @Prop({ type: Date, default: Date.now })
  changedAt!: Date;
}

export const RegistrationStatusHistorySchema =
  SchemaFactory.createForClass(RegistrationStatusHistory);

@Schema({ collection: 'training_registrations', timestamps: true })
export class TrainingRegistration {
  @Prop({ required: true, trim: true, uppercase: true, maxlength: 40 })
  registrationNumber!: string;

  @Prop({ type: Types.ObjectId, ref: 'TrainingCourse', required: true })
  courseId!: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'TrainingBatch', required: true })
  batchId!: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'User', required: false })
  userId?: Types.ObjectId;

  @Prop({ required: true, trim: true, maxlength: 120 })
  candidateName!: string;

  @Prop({ required: true, trim: true, lowercase: true, maxlength: 160 })
  email!: string;

  @Prop({ required: true, trim: true, maxlength: 30 })
  phone!: string;

  @Prop({ type: Date })
  dateOfBirth?: Date;

  @Prop({ trim: true, maxlength: 160 })
  companyOrOrganization?: string;

  @Prop({ required: true, trim: true, maxlength: 120 })
  highestQualification!: string;

  @Prop({ type: Number, default: 0, min: 0 })
  ndtExperienceYears!: number;

  @Prop({ trim: true, maxlength: 300 })
  address?: string;

  @Prop({ trim: true, maxlength: 100 })
  city?: string;

  @Prop({ trim: true, maxlength: 100 })
  state?: string;

  @Prop({ type: [{ type: Types.ObjectId, ref: 'TrainingDocument' }], default: [] })
  documentIds!: Types.ObjectId[];

  @Prop({
    type: String,
    enum: TrainingRegistrationStatus,
    default: TrainingRegistrationStatus.SUBMITTED,
  })
  status!: TrainingRegistrationStatus;

  @Prop({ type: Boolean, required: true })
  disclaimerAccepted!: boolean;

  @Prop({ type: [RegistrationStatusHistorySchema], default: [] })
  statusHistory!: RegistrationStatusHistory[];

  @Prop({ type: Types.ObjectId, ref: 'User' })
  reviewedBy?: Types.ObjectId;

  @Prop({ trim: true, maxlength: 1000 })
  reviewNotes?: string;

  @Prop({ type: Date })
  confirmedAt?: Date;

  @Prop({ type: Date })
  completedAt?: Date;

  @Prop({ trim: true, uppercase: true, maxlength: 50 })
  certificateNumber?: string;

  @Prop({ type: Boolean, default: false })
  certificateIssued?: boolean;

  @Prop({ type: Date })
  certificateIssuedAt?: Date;

  @Prop({ type: Types.ObjectId, ref: 'User' })
  certificateIssuedBy?: Types.ObjectId;

  @Prop({ trim: true, maxlength: 500 })
  certificateRemarks?: string;

  @Prop({ trim: true, maxlength: 500 })
  candidatePhotoUrl?: string;

  @Prop({ type: Number, min: 1 })
  trainingHours?: number;

  @Prop({ type: Date })
  validTill?: Date;

  @Prop({ trim: true, maxlength: 120 })
  examinerName?: string;

  @Prop({ trim: true, maxlength: 200 })
  examinerDetails?: string;

  @Prop({ type: Number, min: 0 })
  generalMarksObtained?: number;

  @Prop({ type: Number, min: 1 })
  generalTotalMarks?: number;

  @Prop({ type: Number, min: 0 })
  specificMarksObtained?: number;

  @Prop({ type: Number, min: 1 })
  specificTotalMarks?: number;

  @Prop({ type: Number, min: 0 })
  practicalMarksObtained?: number;

  @Prop({ type: Number, min: 1 })
  practicalTotalMarks?: number;

  @Prop({ trim: true, maxlength: 80 })
  nearVision?: string;

  @Prop({ trim: true, maxlength: 80 })
  colorVision?: string;

  @Prop({ trim: true, maxlength: 80 })
  shadesOfGray?: string;

  @Prop({ type: Date })
  eyeExamDate?: Date;
}

export const TrainingRegistrationSchema = SchemaFactory.createForClass(TrainingRegistration);

TrainingRegistrationSchema.index({ registrationNumber: 1 }, { unique: true });
TrainingRegistrationSchema.index({ batchId: 1, email: 1 });
TrainingRegistrationSchema.index({ userId: 1, createdAt: -1 });
TrainingRegistrationSchema.index({ email: 1, createdAt: -1 });
TrainingRegistrationSchema.index({ certificateNumber: 1 }, { unique: true, sparse: true });
TrainingRegistrationSchema.index({ status: 1, createdAt: -1 });
