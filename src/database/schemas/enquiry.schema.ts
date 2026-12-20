import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type EnquiryDocument = HydratedDocument<Enquiry>;

export enum EnquiryPriority {
  LOW = 'LOW',
  MEDIUM = 'MEDIUM',
  HIGH = 'HIGH',
  URGENT = 'URGENT',
}

export enum EnquiryStatus {
  NEW = 'NEW',
  ASSIGNED = 'ASSIGNED',
  IN_PROGRESS = 'IN_PROGRESS',
  AWAITING_CUSTOMER = 'AWAITING_CUSTOMER',
  QUOTED = 'QUOTED',
  WON = 'WON',
  LOST = 'LOST',
  CLOSED = 'CLOSED',
}

export enum EnquirySource {
  WEBSITE = 'WEBSITE',
  QUOTE_FORM = 'QUOTE_FORM',
  SERVICE_PAGE = 'SERVICE_PAGE',
  TRAINING_PAGE = 'TRAINING_PAGE',
}

@Schema({ _id: false })
export class EnquiryStatusHistory {
  @Prop({ type: String, enum: EnquiryStatus, required: true })
  status!: EnquiryStatus;

  @Prop({ type: Types.ObjectId, ref: 'User' })
  changedBy?: Types.ObjectId;

  @Prop({ trim: true, maxlength: 500 })
  notes?: string;

  @Prop({ type: Date, default: Date.now })
  changedAt!: Date;
}

export const EnquiryStatusHistorySchema = SchemaFactory.createForClass(EnquiryStatusHistory);

@Schema({ collection: 'enquiries', timestamps: true })
export class Enquiry {
  @Prop({ required: true, trim: true, uppercase: true, maxlength: 40 })
  enquiryNumber!: string;

  @Prop({ required: true, trim: true, maxlength: 120 })
  customerName!: string;

  @Prop({ required: true, trim: true, lowercase: true, maxlength: 160 })
  email!: string;

  @Prop({ required: true, trim: true, maxlength: 30 })
  phone!: string;

  @Prop({ trim: true, maxlength: 160 })
  companyName?: string;

  @Prop({ trim: true, maxlength: 120 })
  industry?: string;

  @Prop({ type: [String], default: [] })
  requestedServices!: string[];

  @Prop({ trim: true, maxlength: 180 })
  projectLocation?: string;

  @Prop({ required: true, trim: true, maxlength: 3000 })
  projectDescription!: string;

  @Prop({ type: Date })
  expectedDate?: Date;

  @Prop({ type: [{ type: Types.ObjectId, ref: 'MediaAsset' }], default: [] })
  attachmentMediaIds!: Types.ObjectId[];

  @Prop({ type: Types.ObjectId, ref: 'User' })
  assignedTo?: Types.ObjectId;

  @Prop({ type: String, enum: EnquiryPriority, default: EnquiryPriority.MEDIUM })
  priority!: EnquiryPriority;

  @Prop({ type: String, enum: EnquiryStatus, default: EnquiryStatus.NEW })
  status!: EnquiryStatus;

  @Prop({ type: Date })
  followUpDate?: Date;

  @Prop({ trim: true, maxlength: 120 })
  idempotencyKey?: string;

  @Prop({ type: String, enum: EnquirySource, default: EnquirySource.WEBSITE })
  source!: EnquirySource;

  @Prop({ type: [EnquiryStatusHistorySchema], default: [] })
  statusHistory!: EnquiryStatusHistory[];

  @Prop({ type: Types.ObjectId, ref: 'Client' })
  clientId?: Types.ObjectId;

  @Prop({ type: Boolean, default: false })
  isDeleted!: boolean;

  @Prop({ type: Date })
  deletedAt?: Date;
}

export const EnquirySchema = SchemaFactory.createForClass(Enquiry);

EnquirySchema.index({ enquiryNumber: 1 }, { unique: true });
EnquirySchema.index({ idempotencyKey: 1 }, { unique: true, sparse: true });
EnquirySchema.index({ status: 1, createdAt: -1 });
EnquirySchema.index({ assignedTo: 1, status: 1 });
EnquirySchema.index({ email: 1, createdAt: -1 });
EnquirySchema.index({ isDeleted: 1 });
