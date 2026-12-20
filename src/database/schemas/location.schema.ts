import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type LocationDocument = HydratedDocument<Location>;

export enum LocationType {
  HEAD_OFFICE = 'HEAD_OFFICE',
  BRANCH_OFFICE = 'BRANCH_OFFICE',
  TRAINING_CENTER = 'TRAINING_CENTER',
}

@Schema({ collection: 'locations', timestamps: true })
export class Location {
  @Prop({ required: true, trim: true, maxlength: 120 })
  name!: string;

  @Prop({ type: String, enum: LocationType, required: true })
  type!: LocationType;

  @Prop({ required: true, trim: true, maxlength: 200 })
  addressLine1!: string;

  @Prop({ trim: true, maxlength: 200 })
  addressLine2?: string;

  @Prop({ required: true, trim: true, maxlength: 100 })
  city!: string;

  @Prop({ trim: true, maxlength: 100 })
  district?: string;

  @Prop({ required: true, trim: true, maxlength: 100 })
  state!: string;

  @Prop({ required: true, trim: true, maxlength: 20 })
  postalCode!: string;

  @Prop({ required: true, trim: true, default: 'India', maxlength: 80 })
  country!: string;

  @Prop({ type: [String], default: [] })
  phones!: string[];

  @Prop({ type: [String], default: [] })
  emails!: string[];

  @Prop({ type: Boolean, default: false })
  isPrimary!: boolean;

  @Prop({ type: Boolean, default: true })
  isActive!: boolean;
}

export const LocationSchema = SchemaFactory.createForClass(Location);

LocationSchema.index({ type: 1, isActive: 1 });
