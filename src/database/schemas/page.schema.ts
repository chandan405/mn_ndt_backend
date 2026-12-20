import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type PageDocument = HydratedDocument<Page>;

export enum PageStatus {
  DRAFT = 'DRAFT',
  PUBLISHED = 'PUBLISHED',
}

@Schema({ _id: false })
export class PageSection {
  @Prop({ required: true, trim: true })
  key!: string;

  @Prop({ required: true, trim: true })
  heading!: string;

  @Prop({ trim: true })
  body?: string;

  @Prop({ type: [String], default: [] })
  items!: string[];

  @Prop({ type: Number, default: 0 })
  order!: number;
}

export const PageSectionSchema = SchemaFactory.createForClass(PageSection);

@Schema({ collection: 'pages', timestamps: true })
export class Page {
  @Prop({ required: true, trim: true, lowercase: true, maxlength: 140 })
  slug!: string;

  @Prop({ required: true, trim: true, maxlength: 180 })
  title!: string;

  @Prop({ trim: true, maxlength: 300 })
  subtitle?: string;

  @Prop({ trim: true })
  heroImageUrl?: string;

  @Prop({ type: [PageSectionSchema], default: [] })
  sections!: PageSection[];

  @Prop({ type: String, enum: PageStatus, default: PageStatus.DRAFT })
  status!: PageStatus;

  @Prop({ type: Types.ObjectId, ref: 'SeoMetadata' })
  seoId?: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'User' })
  updatedBy?: Types.ObjectId;

  @Prop({ type: Boolean, default: false })
  isDeleted!: boolean;

  @Prop({ type: Date })
  deletedAt?: Date;
}

export const PageSchema = SchemaFactory.createForClass(Page);

PageSchema.index({ slug: 1 }, { unique: true });
PageSchema.index({ status: 1, isDeleted: 1 });
