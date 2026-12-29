import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type UserDocument = HydratedDocument<User>;

export enum UserStatus {
  ACTIVE = 'ACTIVE',
  INACTIVE = 'INACTIVE',
  SUSPENDED = 'SUSPENDED',
}

export enum UserType {
  STAFF = 'STAFF',
  CUSTOMER = 'CUSTOMER', // Reserved for Release 2 Customer Portal
  TRAINEE = 'TRAINEE',
}

@Schema({ collection: 'users', timestamps: true })
export class User {
  @Prop({ required: true, trim: true, lowercase: true, maxlength: 160 })
  email!: string;

  @Prop({ required: true, select: false })
  passwordHash!: string;

  @Prop({ required: true, trim: true, maxlength: 80 })
  firstName!: string;

  @Prop({ required: true, trim: true, maxlength: 80 })
  lastName!: string;

  @Prop({ trim: true, maxlength: 30 })
  phone?: string;

  @Prop({ type: [{ type: Types.ObjectId, ref: 'Role' }], default: [] })
  roleIds!: Types.ObjectId[];

  @Prop({ type: [String], default: [] })
  directPermissions!: string[];

  @Prop({ type: [String], default: [] })
  revokedPermissions!: string[];

  @Prop({ type: String, enum: UserStatus, default: UserStatus.ACTIVE })
  status!: UserStatus;

  @Prop({ type: String, enum: UserType, default: UserType.STAFF })
  userType!: UserType;

  @Prop({ type: Types.ObjectId, ref: 'Client', required: false })
  clientId?: Types.ObjectId;

  @Prop({ trim: true, maxlength: 120 })
  highestQualification?: string;

  @Prop({ trim: true, maxlength: 160 })
  companyOrOrganization?: string;

  @Prop({ type: Number, min: 0 })
  ndtExperienceYears?: number;

  @Prop({ type: Date })
  dateOfBirth?: Date;

  @Prop({ trim: true, maxlength: 300 })
  address?: string;

  @Prop({ trim: true, maxlength: 100 })
  city?: string;

  @Prop({ trim: true, maxlength: 100 })
  state?: string;

  @Prop({ trim: true, maxlength: 500 })
  profilePhotoUrl?: string;

  @Prop({ type: Date })
  lastLoginAt?: Date;

  @Prop({ type: Number, default: 0 })
  failedLoginAttempts!: number;

  @Prop({ type: Date })
  lockUntil?: Date;

  @Prop({ type: Date })
  passwordChangedAt?: Date;

  @Prop({ type: String, select: false })
  passwordResetTokenHash?: string;

  @Prop({ type: Date })
  passwordResetExpiresAt?: Date;

  @Prop({ type: Boolean, default: false })
  isDeleted!: boolean;

  @Prop({ type: Date })
  deletedAt?: Date;
}

export const UserSchema = SchemaFactory.createForClass(User);

UserSchema.index({ email: 1 }, { unique: true });
UserSchema.index({ status: 1, userType: 1 });
UserSchema.index({ isDeleted: 1 });
