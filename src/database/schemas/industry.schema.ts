import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type IndustryDocument = HydratedDocument<Industry>;

@Schema({ collection: 'industries', timestamps: true })
export class Industry {
  @Prop({ required: true, trim: true, lowercase: true, maxlength: 140 })
  slug!: string;

  @Prop({ required: true, trim: true, maxlength: 140 })
  name!: string;

  @Prop({ required: true, trim: true, maxlength: 350 })
  shortDescription!: string;

  @Prop({ required: true, trim: true })
  overview!: string;

  @Prop({ type: [String], default: [] })
  inspectionRequirements!: string[];

  @Prop({ type: [String], default: [] })
  verifiedCapabilities!: string[];

  @Prop({ type: [{ type: Types.ObjectId, ref: 'NdtService' }], default: [] })
  applicableServiceIds!: Types.ObjectId[];

  @Prop({ trim: true })
  heroImageUrl?: string;

  @Prop({ trim: true, maxlength: 400 })
  clarificationNote?: string;

  @Prop({ type: Number, default: 0 })
  displayOrder!: number;

  @Prop({ type: Boolean, default: true })
  isPublished!: boolean;

  @Prop({ type: Boolean, default: false })
  isDeleted!: boolean;

  @Prop({ type: Date })
  deletedAt?: Date;
}

export const IndustrySchema = SchemaFactory.createForClass(Industry);

IndustrySchema.index({ slug: 1 }, { unique: true });
IndustrySchema.index({ isPublished: 1, displayOrder: 1 });
IndustrySchema.index({ isDeleted: 1 });
