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
  Matches,
  MaxLength,
  Min,
  MinLength,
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

export class CompleteTrainingRegistrationDto {
  @ApiPropertyOptional({ description: 'Completion date ISO string (defaults to now)' })
  @IsOptional()
  @IsDateString()
  completedAt?: string;

  @ApiPropertyOptional({
    description: 'Optional custom certificate number (auto-generated if omitted)',
  })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  certificateNumber?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(500)
  certificateRemarks?: string;

  @ApiPropertyOptional({ description: 'Trainee passport photo URL for the certificate' })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  candidatePhotoUrl?: string;

  @ApiPropertyOptional({ example: 40 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  trainingHours?: number;

  @ApiPropertyOptional({ description: 'Certificate validity expiry ISO date' })
  @IsOptional()
  @IsDateString()
  validTill?: string;

  @ApiPropertyOptional({ example: 'Technical Head / ASNT Level III' })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  examinerName?: string;

  @ApiPropertyOptional({ example: 'ASNT NDT Level III (UT, MT, PT, RT, VT)' })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  examinerDetails?: string;

  @ApiPropertyOptional({ example: 36 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  generalMarksObtained?: number;

  @ApiPropertyOptional({ example: 40 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  generalTotalMarks?: number;

  @ApiPropertyOptional({ example: 18 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  specificMarksObtained?: number;

  @ApiPropertyOptional({ example: 20 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  specificTotalMarks?: number;

  @ApiPropertyOptional({ example: 91 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  practicalMarksObtained?: number;

  @ApiPropertyOptional({ example: 100 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  practicalTotalMarks?: number;

  @ApiPropertyOptional({ example: 'J1 at 12 inch' })
  @IsOptional()
  @IsString()
  @MaxLength(80)
  nearVision?: string;

  @ApiPropertyOptional({ example: 'Normal' })
  @IsOptional()
  @IsString()
  @MaxLength(80)
  colorVision?: string;

  @ApiPropertyOptional({ example: 'Normal' })
  @IsOptional()
  @IsString()
  @MaxLength(80)
  shadesOfGray?: string;

  @ApiPropertyOptional({ description: 'Date of eye examination ISO string' })
  @IsOptional()
  @IsDateString()
  eyeExamDate?: string;
}

const STRONG_PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z\d]).+$/;

export class AdminCreateTraineeDto {
  @ApiProperty({ example: 'Aarav' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(80)
  firstName!: string;

  @ApiProperty({ example: 'Sharma' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(80)
  lastName!: string;

  @ApiProperty({ example: 'trainee@example.com' })
  @IsEmail()
  @MaxLength(160)
  email!: string;

  @ApiProperty({ example: '+91 9876543210' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(30)
  phone!: string;

  @ApiProperty({ minLength: 10 })
  @IsString()
  @MinLength(10)
  @Matches(STRONG_PASSWORD_REGEX, {
    message: 'Password must contain uppercase, lowercase, number, and special character',
  })
  password!: string;

  @ApiPropertyOptional({ example: 'B.Tech Mechanical Engineering' })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  highestQualification?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(160)
  companyOrOrganization?: string;

  @ApiPropertyOptional({ example: 2 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  ndtExperienceYears?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  dateOfBirth?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(300)
  address?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(100)
  city?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(100)
  state?: string;

  @ApiProperty({ description: 'Mandatory trainee passport photo URL' })
  @IsString()
  @IsNotEmpty({ message: 'Trainee passport photo is required' })
  @MaxLength(500)
  profilePhotoUrl!: string;
}

export class AdminUpdateTraineeDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(80)
  firstName?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(80)
  lastName?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(30)
  phone?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(120)
  highestQualification?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(160)
  companyOrOrganization?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  ndtExperienceYears?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(100)
  city?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(100)
  state?: string;

  @ApiProperty({ description: 'Mandatory trainee passport photo URL' })
  @IsString()
  @IsNotEmpty({ message: 'Trainee passport photo is required' })
  @MaxLength(500)
  profilePhotoUrl!: string;
}
