import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type ProjectCategoryDocument = HydratedDocument<ProjectCategory>;

@Schema({ collection: 'project_categories', timestamps: true })
export class ProjectCategory {
  @Prop({ required: true, trim: true, lowercase: true, maxlength: 100 })
  slug!: string;

  @Prop({ required: true, trim: true, maxlength: 120 })
  name!: string;

  @Prop({ trim: true, maxlength: 300 })
  description?: string;

  @Prop({ type: Boolean, default: true })
  isActive!: boolean;
}

export const ProjectCategorySchema = SchemaFactory.createForClass(ProjectCategory);

ProjectCategorySchema.index({ slug: 1 }, { unique: true });
