import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type TestimonialDocument = HydratedDocument<Testimonial>;

@Schema({ collection: 'testimonials', timestamps: true })
export class Testimonial {
  @Prop({ required: true, trim: true, maxlength: 120 })
  clientName!: string;

  @Prop({ required: true, trim: true, maxlength: 150 })
  clientCompany!: string;

  @Prop({ trim: true, maxlength: 120 })
  designation?: string;

  @Prop({ required: true, trim: true, maxlength: 1000 })
  quote!: string;

  @Prop({ type: Types.ObjectId, ref: 'Project' })
  projectId?: Types.ObjectId;

  @Prop({ type: Boolean, default: false })
  isVerified!: boolean;

  @Prop({ type: Boolean, default: false })
  isPublished!: boolean;

  @Prop({ type: Number, default: 0 })
  displayOrder!: number;

  @Prop({ type: Boolean, default: false })
  isDeleted!: boolean;

  @Prop({ type: Date })
  deletedAt?: Date;
}

export const TestimonialSchema = SchemaFactory.createForClass(Testimonial);

TestimonialSchema.index({ isPublished: 1, isVerified: 1, displayOrder: 1 });
