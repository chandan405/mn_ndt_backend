import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type TrainingDocumentRecord = HydratedDocument<TrainingDocument>;

export enum TrainingDocType {
  ID_PROOF = 'ID_PROOF',
  QUALIFICATION_CERTIFICATE = 'QUALIFICATION_CERTIFICATE',
  EXPERIENCE_LETTER = 'EXPERIENCE_LETTER',
  PHOTO = 'PHOTO',
  OTHER = 'OTHER',
}

export enum DocumentVerificationStatus {
  PENDING = 'PENDING',
  VERIFIED = 'VERIFIED',
  REJECTED = 'REJECTED',
}

@Schema({ collection: 'training_documents', timestamps: true })
export class TrainingDocument {
  @Prop({ type: Types.ObjectId, ref: 'TrainingRegistration' })
  registrationId?: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'MediaAsset', required: true })
  mediaAssetId!: Types.ObjectId;

  @Prop({ type: String, enum: TrainingDocType, required: true })
  documentType!: TrainingDocType;

  @Prop({ required: true, trim: true, maxlength: 255 })
  originalFileName!: string;

  @Prop({
    type: String,
    enum: DocumentVerificationStatus,
    default: DocumentVerificationStatus.PENDING,
  })
  verificationStatus!: DocumentVerificationStatus;

  @Prop({ type: Types.ObjectId, ref: 'User' })
  verifiedBy?: Types.ObjectId;

  @Prop({ trim: true, maxlength: 500 })
  notes?: string;
}

export const TrainingDocumentSchema = SchemaFactory.createForClass(TrainingDocument);

TrainingDocumentSchema.index({ registrationId: 1 });
TrainingDocumentSchema.index({ verificationStatus: 1 });
