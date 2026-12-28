import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type ServiceDocument = HydratedDocument<Service>;

export enum ServiceCategory {
  CONSULTANCY = 'CONSULTANCY',
  THIRD_PARTY_INSPECTION = 'THIRD_PARTY_INSPECTION',
  CONDITION_MONITORING = 'CONDITION_MONITORING',
  MANPOWER_SUPPLY = 'MANPOWER_SUPPLY',
  OTHER = 'OTHER',
  INSPECTION = 'INSPECTION',
  TESTING = 'TESTING',
}

@Schema({ collection: 'services', timestamps: true })
export class Service {
  @Prop({ required: true, trim: true, lowercase: true, maxlength: 140 })
  slug!: string;

  @Prop({ required: true, trim: true, maxlength: 160 })
  title!: string;

  @Prop({ type: String, enum: ServiceCategory, required: true })
  category!: ServiceCategory;

  @Prop({ required: true, trim: true, maxlength: 350 })
  shortDescription!: string;

  @Prop({ required: true, trim: true })
  fullDescription!: string;

  @Prop({ trim: true })
  heroImageUrl?: string;

  @Prop({ type: [String], default: [] })
  keyOfferings!: string[];

  @Prop({ type: [String], default: [] })
  deliverables!: string[];

  @Prop({ type: [String], default: [] })
  applicableStandards!: string[];

  @Prop({ type: [{ type: Types.ObjectId, ref: 'Industry' }], default: [] })
  industryIds!: Types.ObjectId[];

  @Prop({ type: Number, default: 0 })
  displayOrder!: number;

  @Prop({ type: Boolean, default: true })
  isPublished!: boolean;

  @Prop({ type: Boolean, default: false })
  isDeleted!: boolean;

  @Prop({ type: Date })
  deletedAt?: Date;
}

export const ServiceSchema = SchemaFactory.createForClass(Service);

ServiceSchema.index({ slug: 1 }, { unique: true });
ServiceSchema.index({ category: 1, isPublished: 1, displayOrder: 1 });
ServiceSchema.index({ isDeleted: 1 });
