import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class PaginationMetaDto {
  @ApiProperty({ example: 1 })
  page!: number;

  @ApiProperty({ example: 20 })
  limit!: number;

  @ApiProperty({ example: 100 })
  total!: number;

  @ApiProperty({ example: 5 })
  totalPages!: number;
}

export interface ApiSuccessResponse<T> {
  success: true;
  message: string;
  data: T;
  meta: PaginationMetaDto | null;
}

export interface ApiErrorDetail {
  field?: string;
  message: string;
}

export interface ApiErrorResponse {
  success: false;
  message: string;
  errorCode: string;
  errors: ApiErrorDetail[];
}

export class ApiResponseDto<T> implements ApiSuccessResponse<T> {
  @ApiProperty({ example: true })
  readonly success = true as const;

  @ApiProperty({ example: 'Request processed successfully' })
  message!: string;

  data!: T;

  @ApiPropertyOptional({ type: PaginationMetaDto, nullable: true })
  meta!: PaginationMetaDto | null;
}
