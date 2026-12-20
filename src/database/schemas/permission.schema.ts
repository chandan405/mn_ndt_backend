import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type PermissionDocument = HydratedDocument<Permission>;

@Schema({ collection: 'permissions', timestamps: true })
export class Permission {
  @Prop({ required: true, trim: true, lowercase: true, maxlength: 80 })
  code!: string;

  @Prop({ required: true, trim: true, maxlength: 50 })
  module!: string;

  @Prop({ required: true, trim: true, maxlength: 50 })
  action!: string;

  @Prop({ trim: true, maxlength: 250 })
  description?: string;
}

export const PermissionSchema = SchemaFactory.createForClass(Permission);

PermissionSchema.index({ code: 1 }, { unique: true });
PermissionSchema.index({ module: 1 });
