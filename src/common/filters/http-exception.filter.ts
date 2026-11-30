import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  Logger,
} from '@nestjs/common';
import { Response } from 'express';
import { QueryFailedError } from 'typeorm';

const DEFAULT_CODES: Record<number, string> = {
  400: 'BAD_REQUEST',
  401: 'UNAUTHENTICATED',
  403: 'FORBIDDEN',
  404: 'NOT_FOUND',
  409: 'CONFLICT',
  422: 'UNPROCESSABLE',
  429: 'TOO_MANY_REQUESTS',
};

interface ErrorBody {
  code?: string;
  message?: string | string[];
  fields?: Record<string, string>;
}

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger('Exceptions');

  catch(exception: unknown, host: ArgumentsHost) {
    const res = host.switchToHttp().getResponse<Response>();
    let status = 500;
    let code = 'INTERNAL_ERROR';
    let message = 'Something went wrong. Please try again.';
    let fields: Record<string, string> | undefined;

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const body = exception.getResponse() as string | ErrorBody;
      if (typeof body === 'object' && body.code) {
        code = body.code;
        message = body.message as string;
        fields = body.fields;
      } else {
        code = DEFAULT_CODES[status] ?? `HTTP_${status}`;
        const raw =
          typeof body === 'string' ? body : (body.message ?? exception.message);
        message = Array.isArray(raw) ? raw.join(', ') : raw;
      }
    } else if (
      exception instanceof QueryFailedError &&
      (exception as QueryFailedError & { code?: string }).code === '23505'
    ) {
      // unique_violation from Postgres
      status = 409;
      code = 'CONFLICT';
      message = 'A record with these details already exists.';
    } else {
      // unknown error: log the stack, never send it to the client
      this.logger.error(
        exception instanceof Error ? exception.stack : String(exception),
      );
    }

    res.status(status).json({
      success: false,
      error: {
        statusCode: status,
        code,
        message,
        ...(fields ? { fields } : {}),
      },
    });
  }
}
