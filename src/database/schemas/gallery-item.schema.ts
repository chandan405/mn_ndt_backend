import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type GalleryItemDocument = HydratedDocument<GalleryItem>;

export enum GalleryCategory {
  TRAINING = 'TRAINING',
  MACHINES = 'MACHINES',
  EVENTS = 'EVENTS',
  SERVICES = 'SERVICES',
}

@Schema({ collection: 'gallery_items', timestamps: true })
export class GalleryItem {
  @Prop({ required: true, trim: true, maxlength: 160 })
  title!: string;

  @Prop({ required: true, trim: true, lowercase: true, maxlength: 180 })
  slug!: string;

  @Prop({ type: String, enum: GalleryCategory, required: true })
  category!: GalleryCategory;

  @Prop({ trim: true, maxlength: 600 })
  description?: string;

  @Prop({ required: true, trim: true })
  imageUrl!: string;

  @Prop({ trim: true, maxlength: 140 })
  location?: string;

  @Prop({ type: Date })
  capturedDate?: Date;

  @Prop({ type: [String], default: [] })
  tags!: string[];

  @Prop({ type: Boolean, default: false })
  isFeatured!: boolean;

  @Prop({ type: Number, default: 0 })
  displayOrder!: number;

  @Prop({ type: Boolean, default: true })
  isPublished!: boolean;

  @Prop({ type: Boolean, default: false })
  isDeleted!: boolean;

  @Prop({ type: Date })
  deletedAt?: Date;
}

export const GalleryItemSchema = SchemaFactory.createForClass(GalleryItem);

GalleryItemSchema.index({ slug: 1 }, { unique: true });
GalleryItemSchema.index({ category: 1, isPublished: 1, displayOrder: 1 });
GalleryItemSchema.index({ isDeleted: 1 });
