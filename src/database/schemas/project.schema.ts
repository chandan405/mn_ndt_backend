import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type ProjectDocument = HydratedDocument<Project>;

export enum ProjectStatus {
  COMPLETED = 'COMPLETED',
  ONGOING = 'ONGOING',
  ARCHIVED = 'ARCHIVED',
}

@Schema({ collection: 'projects', timestamps: true })
export class Project {
  @Prop({ required: true, trim: true, lowercase: true, maxlength: 160 })
  slug!: string;

  @Prop({ required: true, trim: true, maxlength: 180 })
  title!: string;

  @Prop({ type: Types.ObjectId, ref: 'ProjectCategory' })
  categoryId?: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Client' })
  clientId?: Types.ObjectId;

  @Prop({ trim: true, maxlength: 160 })
  clientNameDisplay?: string;

  @Prop({ type: Types.ObjectId, ref: 'Industry' })
  industryId?: Types.ObjectId;

  @Prop({ trim: true, maxlength: 160 })
  location?: string;

  @Prop({ required: true, trim: true, maxlength: 500 })
  scopeSummary!: string;

  @Prop({ trim: true })
  challenge?: string;

  @Prop({ trim: true })
  solution?: string;

  @Prop({ type: [String], default: [] })
  methodsUsed!: string[];

  @Prop({ type: [String], default: [] })
  standardsApplied!: string[];

  @Prop({ type: Number, min: 2021, max: 2100 })
  completionYear?: number;

  @Prop({ type: String, enum: ProjectStatus, default: ProjectStatus.COMPLETED })
  status!: ProjectStatus;

  @Prop({ trim: true })
  heroImageUrl?: string;

  @Prop({ type: [String], default: [] })
  galleryUrls!: string[];

  @Prop({ type: Boolean, default: false })
  isFeatured!: boolean;

  @Prop({ type: Boolean, default: false })
  isPublished!: boolean;

  @Prop({ type: Boolean, default: false })
  isDeleted!: boolean;

  @Prop({ type: Date })
  deletedAt?: Date;
}

export const ProjectSchema = SchemaFactory.createForClass(Project);

ProjectSchema.index({ slug: 1 }, { unique: true });
ProjectSchema.index({ isPublished: 1, isFeatured: 1, completionYear: -1 });
ProjectSchema.index({ industryId: 1, categoryId: 1 });
ProjectSchema.index({ isDeleted: 1 });
