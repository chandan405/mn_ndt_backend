import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Schema as MongooseSchema, Types } from 'mongoose';

export type AuditLogDocument = HydratedDocument<AuditLog>;

@Schema({ collection: 'audit_logs', timestamps: true })
export class AuditLog {
  @Prop({ type: Types.ObjectId, ref: 'User', required: false })
  userId?: Types.ObjectId;

  @Prop({ trim: true, maxlength: 160 })
  userEmail?: string;

  @Prop({ required: true, trim: true, maxlength: 80 })
  action!: string;

  @Prop({ required: true, trim: true, maxlength: 80 })
  resource!: string;

  @Prop({ trim: true, maxlength: 100 })
  resourceId?: string;

  @Prop({ trim: true, maxlength: 16 })
  method?: string;

  @Prop({ trim: true, maxlength: 300 })
  path?: string;

  @Prop({ type: Number })
  statusCode?: number;

  @Prop({ trim: true, maxlength: 64 })
  ipAddress?: string;

  @Prop({ trim: true, maxlength: 300 })
  userAgent?: string;

  @Prop({ type: MongooseSchema.Types.Mixed })
  changes?: Record<string, unknown>;

  @Prop({ type: MongooseSchema.Types.Mixed })
  metadata?: Record<string, unknown>;
}

export const AuditLogSchema = SchemaFactory.createForClass(AuditLog);

AuditLogSchema.index({ userId: 1, createdAt: -1 });
AuditLogSchema.index({ resource: 1, createdAt: -1 });
AuditLogSchema.index({ action: 1, createdAt: -1 });
