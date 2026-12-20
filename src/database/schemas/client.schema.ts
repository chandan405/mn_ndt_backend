import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type ClientDocument = HydratedDocument<Client>;

export enum ClientVerificationStatus {
  VERIFIED = 'VERIFIED',
  PENDING_CONFIRMATION = 'PENDING_CONFIRMATION',
}

@Schema({ collection: 'clients', timestamps: true })
export class Client {
  @Prop({ required: true, trim: true, maxlength: 150 })
  name!: string;

  @Prop({ required: true, trim: true, lowercase: true, maxlength: 160 })
  slug!: string;

  @Prop({ trim: true, maxlength: 100 })
  industry?: string;

  @Prop({ trim: true })
  logoUrl?: string;

  @Prop({ trim: true })
  websiteUrl?: string;

  @Prop({ trim: true, maxlength: 500 })
  description?: string;

  @Prop({
    type: String,
    enum: ClientVerificationStatus,
    default: ClientVerificationStatus.PENDING_CONFIRMATION,
  })
  verificationStatus!: ClientVerificationStatus;

  @Prop({ type: Boolean, default: false })
  isFeatured!: boolean;

  @Prop({ type: Number, default: 0 })
  displayOrder!: number;

  @Prop({ type: Boolean, default: false })
  isPublished!: boolean;

  @Prop({ type: Boolean, default: false })
  isDeleted!: boolean;

  @Prop({ type: Date })
  deletedAt?: Date;
}

export const ClientSchema = SchemaFactory.createForClass(Client);

ClientSchema.index({ slug: 1 }, { unique: true });
ClientSchema.index({ isPublished: 1, verificationStatus: 1, displayOrder: 1 });
