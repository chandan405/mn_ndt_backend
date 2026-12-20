import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type TeamMemberDocument = HydratedDocument<TeamMember>;

export enum TeamCategory {
  LEADERSHIP = 'LEADERSHIP',
  ENGINEER = 'ENGINEER',
  TECHNICIAN = 'TECHNICIAN',
  INSPECTION = 'INSPECTION',
}

@Schema({ collection: 'team_members', timestamps: true })
export class TeamMember {
  @Prop({ required: true, trim: true, maxlength: 120 })
  fullName!: string;

  @Prop({ required: true, trim: true, maxlength: 120 })
  designation!: string;

  @Prop({ trim: true, maxlength: 100 })
  department?: string;

  @Prop({ type: String, enum: TeamCategory, default: TeamCategory.LEADERSHIP })
  category!: TeamCategory;

  @Prop({ type: [String], default: [] })
  qualifications!: string[];

  @Prop({ type: [String], default: [] })
  certifications!: string[];

  @Prop({ type: Number, min: 0 })
  experienceYears?: number;

  @Prop({ type: [String], default: [] })
  expertise!: string[];

  @Prop({ trim: true, maxlength: 1200 })
  bio?: string;

  @Prop({ trim: true })
  photoUrl?: string;

  @Prop({ type: Number, default: 0 })
  displayOrder!: number;

  @Prop({ type: Boolean, default: false })
  isVerified!: boolean;

  @Prop({ type: Boolean, default: false })
  isPublished!: boolean;

  @Prop({ type: Boolean, default: false })
  isDeleted!: boolean;

  @Prop({ type: Date })
  deletedAt?: Date;
}

export const TeamMemberSchema = SchemaFactory.createForClass(TeamMember);

TeamMemberSchema.index({ category: 1, isPublished: 1, displayOrder: 1 });
TeamMemberSchema.index({ isDeleted: 1 });
