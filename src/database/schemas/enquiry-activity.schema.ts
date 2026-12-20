import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type EnquiryActivityDocument = HydratedDocument<EnquiryActivity>;

export enum EnquiryActivityType {
  NOTE = 'NOTE',
  CALL = 'CALL',
  EMAIL = 'EMAIL',
  MEETING = 'MEETING',
  QUOTATION = 'QUOTATION',
  STATUS_CHANGE = 'STATUS_CHANGE',
  ASSIGNMENT = 'ASSIGNMENT',
}

@Schema({ collection: 'enquiry_activities', timestamps: true })
export class EnquiryActivity {
  @Prop({ type: Types.ObjectId, ref: 'Enquiry', required: true })
  enquiryId!: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'User' })
  createdBy?: Types.ObjectId;

  @Prop({ type: String, enum: EnquiryActivityType, default: EnquiryActivityType.NOTE })
  activityType!: EnquiryActivityType;

  @Prop({ required: true, trim: true, maxlength: 250 })
  summary!: string;

  @Prop({ trim: true, maxlength: 3000 })
  details?: string;

  @Prop({ type: Boolean, default: true })
  isInternal!: boolean;
}

export const EnquiryActivitySchema = SchemaFactory.createForClass(EnquiryActivity);

EnquiryActivitySchema.index({ enquiryId: 1, createdAt: -1 });
