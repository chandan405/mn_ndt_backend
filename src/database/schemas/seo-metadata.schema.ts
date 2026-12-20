import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Schema as MongooseSchema } from 'mongoose';

export type SeoMetadataDocument = HydratedDocument<SeoMetadata>;

@Schema({ collection: 'seo_metadata', timestamps: true })
export class SeoMetadata {
  @Prop({ required: true, trim: true, lowercase: true, maxlength: 200 })
  routePath!: string;

  @Prop({ required: true, trim: true, maxlength: 160 })
  title!: string;

  @Prop({ required: true, trim: true, maxlength: 320 })
  description!: string;

  @Prop({ type: [String], default: [] })
  keywords!: string[];

  @Prop({ trim: true })
  canonicalUrl?: string;

  @Prop({ trim: true, maxlength: 160 })
  ogTitle?: string;

  @Prop({ trim: true, maxlength: 320 })
  ogDescription?: string;

  @Prop({ trim: true })
  ogImageUrl?: string;

  @Prop({ type: Boolean, default: false })
  noIndex!: boolean;

  @Prop({ type: MongooseSchema.Types.Mixed })
  structuredData?: Record<string, unknown>;
}

export const SeoMetadataSchema = SchemaFactory.createForClass(SeoMetadata);

SeoMetadataSchema.index({ routePath: 1 }, { unique: true });
SeoMetadataSchema.index({ noIndex: 1 });
