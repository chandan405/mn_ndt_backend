import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsInt, IsOptional, IsString, Max, Min } from 'class-validator';
import { MediaCategory } from '../../../database/schemas';

export class PresignUploadDto {
  @ApiProperty({ example: 'ut-inspection.jpg' })
  @IsString()
  originalName!: string;

  @ApiProperty({ example: 'image/jpeg' })
  @IsString()
  mimeType!: string;

  @ApiProperty({ example: 245000 })
  @IsInt()
  @Min(1)
  @Max(10 * 1024 * 1024)
  sizeBytes!: number;

  @ApiProperty({ enum: MediaCategory })
  @IsEnum(MediaCategory)
  category!: MediaCategory;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  altText?: string;
}
