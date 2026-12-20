import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type NdtServiceDocument = HydratedDocument<NdtService>;

export enum NdtCategory {
  CONVENTIONAL_NDT = 'CONVENTIONAL_NDT',
  ADVANCED_NDT = 'ADVANCED_NDT',
  CIVIL_NDT = 'CIVIL_NDT',
  CONDITION_MONITORING = 'CONDITION_MONITORING',
}

@Schema({ collection: 'ndt_services', timestamps: true })
export class NdtService {
  @Prop({ required: true, trim: true, uppercase: true, maxlength: 30 })
  code!: string;

  @Prop({ required: true, trim: true, lowercase: true, maxlength: 140 })
  slug!: string;

  @Prop({ required: true, trim: true, maxlength: 160 })
  title!: string;

  @Prop({ type: String, enum: NdtCategory, required: true })
  category!: NdtCategory;

  @Prop({ trim: true })
  heroImageUrl?: string;

  @Prop({ required: true, trim: true, maxlength: 500 })
  introduction!: string;

  @Prop({ required: true, trim: true })
  technicalExplanation!: string;

  @Prop({ trim: true })
  workingPrinciple?: string;

  @Prop({ type: [String], default: [] })
  applications!: string[];

  @Prop({ type: [String], default: [] })
  benefits!: string[];

  @Prop({ type: [String], default: [] })
  inspectionProcess!: string[];

  @Prop({ type: [String], default: [] })
  equipmentInfo!: string[];

  @Prop({ type: [String], default: [] })
  standards!: string[];

  @Prop({ type: [{ type: Types.ObjectId, ref: 'Industry' }], default: [] })
  industryIds!: Types.ObjectId[];

  @Prop({ type: [{ type: Types.ObjectId, ref: 'NdtService' }], default: [] })
  relatedServiceIds!: Types.ObjectId[];

  @Prop({ type: Boolean, default: false })
  isVerified!: boolean;

  @Prop({ type: Boolean, default: true })
  isPublished!: boolean;

  @Prop({ type: Number, default: 0 })
  displayOrder!: number;

  @Prop({ type: Boolean, default: false })
  isDeleted!: boolean;

  @Prop({ type: Date })
  deletedAt?: Date;
}

export const NdtServiceSchema = SchemaFactory.createForClass(NdtService);

NdtServiceSchema.index({ code: 1 }, { unique: true });
NdtServiceSchema.index({ slug: 1 }, { unique: true });
NdtServiceSchema.index({ category: 1, isPublished: 1, displayOrder: 1 });
NdtServiceSchema.index({ isDeleted: 1 });
