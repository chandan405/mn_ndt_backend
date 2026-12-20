import { ApiErrorResponse, ApiSuccessResponse, PaginationMetaDto } from '../dto/api-response.dto';

export function buildSuccessResponse<T>(
  data: T,
  message = 'Request processed successfully',
  meta: PaginationMetaDto | null = null,
): ApiSuccessResponse<T> {
  return {
    success: true,
    message,
    data,
    meta,
  };
}

export function buildPaginationMeta(page: number, limit: number, total: number): PaginationMetaDto {
  return {
    page,
    limit,
    total,
    totalPages: total === 0 ? 0 : Math.ceil(total / limit),
  };
}

export function buildErrorResponse(
  message: string,
  errorCode: string,
  errors: Array<{ field?: string; message: string }> = [],
): ApiErrorResponse {
  return {
    success: false,
    message,
    errorCode,
    errors,
  };
}
