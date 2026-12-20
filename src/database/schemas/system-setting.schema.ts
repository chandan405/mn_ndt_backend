import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Schema as MongooseSchema, Types } from 'mongoose';

export type SystemSettingDocument = HydratedDocument<SystemSetting>;

export enum SystemSettingCategory {
  GENERAL = 'GENERAL',
  SECURITY = 'SECURITY',
  EMAIL = 'EMAIL',
  STORAGE = 'STORAGE',
  CRM = 'CRM',
  TRAINING = 'TRAINING',
}

@Schema({ collection: 'system_settings', timestamps: true })
export class SystemSetting {
  @Prop({ required: true, trim: true, maxlength: 120 })
  key!: string;

  @Prop({ type: MongooseSchema.Types.Mixed, required: true })
  value!: unknown;

  @Prop({ type: String, enum: SystemSettingCategory, default: SystemSettingCategory.GENERAL })
  category!: SystemSettingCategory;

  @Prop({ trim: true, maxlength: 300 })
  description?: string;

  @Prop({ type: Boolean, default: false })
  isSensitive!: boolean;

  @Prop({ type: Types.ObjectId, ref: 'User' })
  updatedBy?: Types.ObjectId;
}

export const SystemSettingSchema = SchemaFactory.createForClass(SystemSetting);

SystemSettingSchema.index({ key: 1 }, { unique: true });
SystemSettingSchema.index({ category: 1 });
