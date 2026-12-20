import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Schema as MongooseSchema, Types } from 'mongoose';

export type SiteSettingDocument = HydratedDocument<SiteSetting>;

@Schema({ collection: 'site_settings', timestamps: true })
export class SiteSetting {
  @Prop({ required: true, trim: true, maxlength: 100 })
  key!: string;

  @Prop({ type: MongooseSchema.Types.Mixed, required: true })
  value!: unknown;

  @Prop({ required: true, trim: true, maxlength: 60 })
  group!: string;

  @Prop({ trim: true, maxlength: 250 })
  description?: string;

  @Prop({ type: Boolean, default: true })
  isPublic!: boolean;

  @Prop({ type: Types.ObjectId, ref: 'User' })
  updatedBy?: Types.ObjectId;
}

export const SiteSettingSchema = SchemaFactory.createForClass(SiteSetting);

SiteSettingSchema.index({ key: 1 }, { unique: true });
SiteSettingSchema.index({ group: 1, isPublic: 1 });
