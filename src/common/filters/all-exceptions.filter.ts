import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Request, Response } from 'express';
import { ApiErrorDetail } from '../dto/api-response.dto';
import { buildErrorResponse } from '../utils/response.util';

interface ExceptionPayload {
  message?: string | string[];
  error?: string;
  errorCode?: string;
  errors?: ApiErrorDetail[];
}

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let message = 'An unexpected internal error occurred';
    let errorCode = 'INTERNAL_SERVER_ERROR';
    let errors: ApiErrorDetail[] = [];

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const exceptionResponse = exception.getResponse();
      errorCode = this.mapStatusToErrorCode(status);

      if (typeof exceptionResponse === 'string') {
        message = exceptionResponse;
      } else if (typeof exceptionResponse === 'object' && exceptionResponse !== null) {
        const payload = exceptionResponse as ExceptionPayload;
        errorCode = payload.errorCode ?? errorCode;

        if (Array.isArray(payload.errors)) {
          errors = payload.errors;
        } else if (Array.isArray(payload.message)) {
          message = 'Validation failed';
          errorCode = 'VALIDATION_ERROR';
          errors = payload.message.map((msg) => ({ message: msg }));
        } else if (typeof payload.message === 'string') {
          message = payload.message;
        }
      }
    } else {
      const errMessage = exception instanceof Error ? exception.message : 'Unknown error';
      const errStack = exception instanceof Error ? exception.stack : undefined;
      this.logger.error(
        `Unhandled exception on ${request.method} ${request.url}: ${errMessage}`,
        errStack,
      );
    }

    response.status(status).json(buildErrorResponse(message, errorCode, errors));
  }

  private mapStatusToErrorCode(status: number): string {
    switch (status as HttpStatus) {
      case HttpStatus.BAD_REQUEST:
        return 'BAD_REQUEST';
      case HttpStatus.UNAUTHORIZED:
        return 'UNAUTHORIZED';
      case HttpStatus.FORBIDDEN:
        return 'FORBIDDEN';
      case HttpStatus.NOT_FOUND:
        return 'NOT_FOUND';
      case HttpStatus.CONFLICT:
        return 'CONFLICT';
      case HttpStatus.TOO_MANY_REQUESTS:
        return 'RATE_LIMIT_EXCEEDED';
      default:
        return status >= 500 ? 'INTERNAL_SERVER_ERROR' : 'HTTP_ERROR';
    }
  }
}
