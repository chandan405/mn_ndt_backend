import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type CompanyProfileDocument = HydratedDocument<CompanyProfile>;

@Schema({ collection: 'company_profiles', timestamps: true })
export class CompanyProfile {
  @Prop({ required: true, trim: true, maxlength: 150 })
  companyName!: string;

  @Prop({ required: true, trim: true, maxlength: 200 })
  legalName!: string;

  @Prop({ required: true, trim: true, maxlength: 200 })
  tagline!: string;

  @Prop({ required: true, trim: true, maxlength: 250 })
  serviceTagline!: string;

  @Prop({ type: Number, min: 1900, max: 2100 })
  establishedYear?: number;

  @Prop({ required: true, trim: true })
  aboutSummary!: string;

  @Prop({ required: true, trim: true })
  vision!: string;

  @Prop({ type: [String], default: [] })
  mission!: string[];

  @Prop({ type: [String], default: [] })
  whyChooseUs!: string[];

  @Prop({ type: [String], default: [] })
  qualityPolicy!: string[];

  @Prop({ type: [String], default: [] })
  safetyCommitment!: string[];

  @Prop({ type: [String], default: [] })
  standardsFollowed!: string[];

  @Prop({ trim: true, lowercase: true })
  primaryEmail?: string;

  @Prop({ trim: true, lowercase: true })
  secondaryEmail?: string;

  @Prop({ trim: true })
  primaryPhone?: string;

  @Prop({ trim: true })
  secondaryPhone?: string;

  @Prop({ trim: true })
  logoUrl?: string;

  @Prop({ trim: true })
  markUrl?: string;

  @Prop({ type: [String], default: [] })
  verificationNotes!: string[];

  @Prop({ type: Boolean, default: true })
  isActive!: boolean;

  @Prop({ type: Types.ObjectId, ref: 'User' })
  updatedBy?: Types.ObjectId;
}

export const CompanyProfileSchema = SchemaFactory.createForClass(CompanyProfile);

CompanyProfileSchema.index({ isActive: 1 });
