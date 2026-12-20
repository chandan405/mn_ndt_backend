import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Schema as MongooseSchema } from 'mongoose';

export type EmailLogDocument = HydratedDocument<EmailLog>;

export enum EmailDeliveryStatus {
  QUEUED = 'QUEUED',
  SENT = 'SENT',
  FAILED = 'FAILED',
}

@Schema({ collection: 'email_logs', timestamps: true })
export class EmailLog {
  @Prop({ required: true, trim: true, lowercase: true, maxlength: 160 })
  to!: string;

  @Prop({ required: true, trim: true, maxlength: 250 })
  subject!: string;

  @Prop({ required: true, trim: true, maxlength: 80 })
  templateName!: string;

  @Prop({ type: String, enum: EmailDeliveryStatus, default: EmailDeliveryStatus.QUEUED })
  status!: EmailDeliveryStatus;

  @Prop({ trim: true, maxlength: 60 })
  provider?: string;

  @Prop({ trim: true, maxlength: 160 })
  providerMessageId?: string;

  @Prop({ trim: true, maxlength: 1000 })
  errorMessage?: string;

  @Prop({ type: MongooseSchema.Types.Mixed })
  metadata?: Record<string, unknown>;

  @Prop({ type: Date })
  sentAt?: Date;
}

export const EmailLogSchema = SchemaFactory.createForClass(EmailLog);

EmailLogSchema.index({ status: 1, createdAt: -1 });
EmailLogSchema.index({ to: 1, createdAt: -1 });
