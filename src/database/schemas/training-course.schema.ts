import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type TrainingCourseDocument = HydratedDocument<TrainingCourse>;

@Schema({ _id: false })
export class SyllabusModule {
  @Prop({ required: true, trim: true })
  title!: string;

  @Prop({ type: [String], default: [] })
  topics!: string[];
}

export const SyllabusModuleSchema = SchemaFactory.createForClass(SyllabusModule);

@Schema({ collection: 'training_courses', timestamps: true })
export class TrainingCourse {
  @Prop({ required: true, trim: true, uppercase: true, maxlength: 30 })
  code!: string;

  @Prop({ required: true, trim: true, lowercase: true, maxlength: 140 })
  slug!: string;

  @Prop({ required: true, trim: true, maxlength: 160 })
  title!: string;

  @Prop({ required: true, trim: true, uppercase: true, maxlength: 20 })
  methodCode!: string;

  @Prop({ required: true, trim: true, maxlength: 40 })
  level!: string;

  @Prop({ required: true, trim: true, maxlength: 250 })
  authorizationBasis!: string;

  @Prop({ required: true, trim: true, maxlength: 600 })
  summary!: string;

  @Prop({ type: Number, required: true, min: 1 })
  durationDays!: number;

  @Prop({ type: Number, min: 0 })
  theoryHours?: number;

  @Prop({ type: Number, min: 0 })
  practicalHours?: number;

  @Prop({ type: [String], default: [] })
  eligibilityCriteria!: string[];

  @Prop({ type: [SyllabusModuleSchema], default: [] })
  syllabusModules!: SyllabusModule[];

  @Prop({ trim: true, maxlength: 500 })
  examinationNote?: string;

  @Prop({ type: Number, min: 0 })
  feeInr?: number;

  @Prop({ type: Types.ObjectId, ref: 'MediaAsset' })
  brochureMediaId?: Types.ObjectId;

  @Prop({ type: Boolean, default: true })
  isPublished!: boolean;

  @Prop({ type: Boolean, default: false })
  isDeleted!: boolean;

  @Prop({ type: Date })
  deletedAt?: Date;
}

export const TrainingCourseSchema = SchemaFactory.createForClass(TrainingCourse);

TrainingCourseSchema.index({ code: 1 }, { unique: true });
TrainingCourseSchema.index({ slug: 1 }, { unique: true });
TrainingCourseSchema.index({ methodCode: 1, isPublished: 1 });
TrainingCourseSchema.index({ isDeleted: 1 });
