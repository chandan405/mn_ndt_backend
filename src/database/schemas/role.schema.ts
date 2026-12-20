import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type RoleDocument = HydratedDocument<Role>;

@Schema({ collection: 'roles', timestamps: true })
export class Role {
  @Prop({ required: true, trim: true, uppercase: true, maxlength: 60 })
  name!: string;

  @Prop({ required: true, trim: true, maxlength: 100 })
  displayName!: string;

  @Prop({ trim: true, maxlength: 300 })
  description?: string;

  @Prop({ type: [String], default: [] })
  permissionCodes!: string[];

  @Prop({ type: Boolean, default: false })
  isSystemRole!: boolean;

  @Prop({ type: Boolean, default: true })
  isActive!: boolean;
}

export const RoleSchema = SchemaFactory.createForClass(Role);

RoleSchema.index({ name: 1 }, { unique: true });
RoleSchema.index({ isActive: 1 });
