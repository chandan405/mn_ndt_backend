import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type ContactMessageDocument = HydratedDocument<ContactMessage>;

export enum ContactMessageStatus {
  NEW = 'NEW',
  READ = 'READ',
  REPLIED = 'REPLIED',
  ARCHIVED = 'ARCHIVED',
}

@Schema({ collection: 'contact_messages', timestamps: true })
export class ContactMessage {
  @Prop({ required: true, trim: true, maxlength: 120 })
  name!: string;

  @Prop({ required: true, trim: true, lowercase: true, maxlength: 160 })
  email!: string;

  @Prop({ trim: true, maxlength: 30 })
  phone?: string;

  @Prop({ trim: true, maxlength: 160 })
  company?: string;

  @Prop({ required: true, trim: true, maxlength: 200 })
  subject!: string;

  @Prop({ required: true, trim: true, maxlength: 3000 })
  message!: string;

  @Prop({ type: String, enum: ContactMessageStatus, default: ContactMessageStatus.NEW })
  status!: ContactMessageStatus;

  @Prop({ trim: true, maxlength: 64 })
  ipAddress?: string;

  @Prop({ type: Boolean, default: false })
  isSpam!: boolean;
}

export const ContactMessageSchema = SchemaFactory.createForClass(ContactMessage);

ContactMessageSchema.index({ status: 1, createdAt: -1 });
