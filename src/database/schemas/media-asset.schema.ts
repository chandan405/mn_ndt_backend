import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type MediaAssetDocument = HydratedDocument<MediaAsset>;

export enum StorageProvider {
  S3 = 'S3',
  CLOUDINARY = 'CLOUDINARY',
}

export enum MediaCategory {
  LOGO = 'LOGO',
  SERVICE = 'SERVICE',
  TEAM = 'TEAM',
  PROJECT = 'PROJECT',
  CLIENT = 'CLIENT',
  TRAINING_DOC = 'TRAINING_DOC',
  TECHNICAL_DOC = 'TECHNICAL_DOC',
  ENQUIRY_ATTACHMENT = 'ENQUIRY_ATTACHMENT',
}

export enum MalwareScanStatus {
  PENDING = 'PENDING',
  CLEAN = 'CLEAN',
  FLAGGED = 'FLAGGED',
}

@Schema({ collection: 'media_assets', timestamps: true })
export class MediaAsset {
  @Prop({ required: true, trim: true, maxlength: 200 })
  fileName!: string;

  @Prop({ required: true, trim: true, maxlength: 255 })
  originalName!: string;

  @Prop({ required: true, trim: true, maxlength: 120 })
  mimeType!: string;

  @Prop({ type: Number, required: true, min: 1 })
  sizeBytes!: number;

  @Prop({ type: String, enum: StorageProvider, default: StorageProvider.S3 })
  storageProvider!: StorageProvider;

  @Prop({ required: true, trim: true })
  bucketOrFolder!: string;

  @Prop({ required: true, trim: true })
  key!: string;

  @Prop({ required: true, trim: true })
  url!: string;

  @Prop({ type: String, enum: MediaCategory, required: true })
  category!: MediaCategory;

  @Prop({ trim: true, maxlength: 200 })
  altText?: string;

  @Prop({ type: Types.ObjectId, ref: 'User' })
  uploadedBy?: Types.ObjectId;

  @Prop({ type: Boolean, default: true })
  isPublic!: boolean;

  @Prop({ type: String, enum: MalwareScanStatus, default: MalwareScanStatus.PENDING })
  scanStatus!: MalwareScanStatus;

  @Prop({ type: Boolean, default: false })
  isDeleted!: boolean;

  @Prop({ type: Date })
  deletedAt?: Date;
}

export const MediaAssetSchema = SchemaFactory.createForClass(MediaAsset);

MediaAssetSchema.index({ key: 1 }, { unique: true });
MediaAssetSchema.index({ category: 1, isDeleted: 1, createdAt: -1 });
