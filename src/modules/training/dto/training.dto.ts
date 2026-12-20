import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsDateString,
  IsEmail,
  IsEnum,
  IsInt,
  IsMongoId,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import {
  TrainingBatchStatus,
  TrainingDocType,
  TrainingMode,
  TrainingRegistrationStatus,
} from '../../../database/schemas';

export class SyllabusModuleDto {
  @ApiProperty()
  @IsString()
  title!: string;

  @ApiProperty({ type: [String] })
  @IsArray()
  @IsString({ each: true })
  topics!: string[];
}

export class CreateTrainingCourseDto {
  @ApiProperty({ example: 'UT-L2' })
  @IsString()
  code!: string;

  @ApiProperty()
  @IsString()
  title!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  slug?: string;

  @ApiProperty({ example: 'UT' })
  @IsString()
  methodCode!: string;

  @ApiProperty({ example: 'Level II' })
  @IsString()
  level!: string;

  @ApiProperty()
  @IsString()
  authorizationBasis!: string;

  @ApiProperty()
  @IsString()
  summary!: string;

  @ApiProperty()
  @IsInt()
  @Min(1)
  durationDays!: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsInt()
  @Min(0)
  theoryHours?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsInt()
  @Min(0)
  practicalHours?: number;

  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  eligibilityCriteria?: string[];

  @ApiPropertyOptional({ type: [SyllabusModuleDto] })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => SyllabusModuleDto)
  syllabusModules?: SyllabusModuleDto[];

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  examinationNote?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsInt()
  @Min(0)
  feeInr?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  isPublished?: boolean;
}

export class CreateTrainingBatchDto {
  @ApiProperty({ example: 'UT-L2-2026-B2' })
  @IsString()
  batchCode!: string;

  @ApiProperty()
  @IsMongoId()
  courseId!: string;

  @ApiProperty()
  @IsString()
  locationName!: string;

  @ApiProperty()
  @IsDateString()
  startDate!: string;

  @ApiProperty()
  @IsDateString()
  endDate!: string;

  @ApiPropertyOptional({ enum: TrainingMode })
  @IsOptional()
  @IsEnum(TrainingMode)
  mode?: TrainingMode;

  @ApiProperty()
  @IsInt()
  @Min(1)
  capacity!: number;

  @ApiPropertyOptional({ enum: TrainingBatchStatus })
  @IsOptional()
  @IsEnum(TrainingBatchStatus)
  status?: TrainingBatchStatus;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  isPublished?: boolean;
}

export class UpdateTrainingCourseDto extends PartialType(CreateTrainingCourseDto) {}
export class UpdateTrainingBatchDto extends PartialType(CreateTrainingBatchDto) {}

export class TrainingDocumentInputDto {
  @ApiProperty()
  @IsMongoId()
  mediaAssetId!: string;

  @ApiProperty({ enum: TrainingDocType })
  @IsEnum(TrainingDocType)
  documentType!: TrainingDocType;

  @ApiProperty()
  @IsString()
  originalFileName!: string;
}

export class CreateTrainingRegistrationDto {
  @ApiProperty()
  @IsMongoId()
  courseId!: string;

  @ApiProperty()
  @IsMongoId()
  batchId!: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  candidateName!: string;

  @ApiProperty()
  @IsEmail()
  email!: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  @MaxLength(30)
  phone!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  dateOfBirth?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  companyOrOrganization?: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  highestQualification!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsInt()
  @Min(0)
  ndtExperienceYears?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  address?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  city?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  state?: string;

  @ApiProperty({
    description: 'Candidate must acknowledge registration does not guarantee certification',
  })
  @IsBoolean()
  disclaimerAccepted!: boolean;

  @ApiPropertyOptional({ type: [TrainingDocumentInputDto] })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => TrainingDocumentInputDto)
  documents?: TrainingDocumentInputDto[];
}

export class ReviewTrainingRegistrationDto {
  @ApiProperty({ enum: TrainingRegistrationStatus })
  @IsEnum(TrainingRegistrationStatus)
  status!: TrainingRegistrationStatus;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  reviewNotes?: string;
}

export class AdminCreateTrainingRegistrationDto {
  @ApiProperty()
  @IsMongoId()
  courseId!: string;

  @ApiProperty()
  @IsMongoId()
  batchId!: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  candidateName!: string;

  @ApiProperty()
  @IsEmail()
  email!: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  @MaxLength(30)
  phone!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  dateOfBirth?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  companyOrOrganization?: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  highestQualification!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsInt()
  @Min(0)
  ndtExperienceYears?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  address?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  city?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  state?: string;

  @ApiPropertyOptional({ enum: TrainingRegistrationStatus })
  @IsOptional()
  @IsEnum(TrainingRegistrationStatus)
  status?: TrainingRegistrationStatus;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  reviewNotes?: string;
}

export class AdminUpdateTrainingRegistrationDto extends PartialType(
  AdminCreateTrainingRegistrationDto,
) {}
