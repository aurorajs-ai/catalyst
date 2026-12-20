import {
  ArgumentsHost,
  BadRequestException,
  Catch,
  ExceptionFilter,
  HttpException,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { DrizzleQueryError } from 'drizzle-orm/errors';
import { randomUUID } from 'node:crypto';
import { RequestContext } from '../../domain/request-context/index.js';

/** The slice of the HTTP response the filter uses; the adapter (express) is the app's choice. */
interface JsonResponse {
  status(code: number): { json(body: unknown): unknown };
}

/** Postgres `invalid_text_representation`: a malformed value, e.g. a non-uuid id for a uuid column. */
const INVALID_TEXT_REPRESENTATION = '22P02';

/**
 * Turns any `DrizzleQueryError` that reaches the edge into a generic response. `DrizzleQueryError`
 * is not an `HttpException`, so `@nestjs/apollo` and Nest's base filter would send its `message`
 * (the full SQL text and bound parameters) to the client. The full detail goes to the server log
 * under the same correlation id the client receives. Database errors only: business errors stay
 * `HttpException`s thrown by the code that detects them.
 */
@Catch(DrizzleQueryError)
export class DatabaseExceptionFilter implements ExceptionFilter<DrizzleQueryError> {
  private readonly logger = new Logger(DatabaseExceptionFilter.name);

  catch(exception: DrizzleQueryError, host: ArgumentsHost): HttpException {
    const correlationId = this.resolveCorrelationId();
    const driverCode = (exception.cause as { code?: string } | undefined)?.code;

    this.logger.error(this.describe(correlationId, exception), this.frames(exception));

    const replacement =
      driverCode === INVALID_TEXT_REPRESENTATION
        ? new BadRequestException({
            statusCode: 400,
            error: 'Bad Request',
            message: 'The request contains a malformed value.',
            translation: 'Errors.DatabaseInvalidInput',
            params: { correlationId },
          })
        : new InternalServerErrorException({
            statusCode: 500,
            error: 'Internal Server Error',
            message: 'The operation could not be completed. See the server log for detail.',
            translation: 'Errors.DatabaseError',
            params: { correlationId },
          });

    if (host.getType() === 'http') {
      host
        .switchToHttp()
        .getResponse<JsonResponse>()
        .status(replacement.getStatus())
        .json(replacement.getResponse());
    }

    // GraphQL (and any other non-HTTP host) surfaces whatever the filter returns.
    return replacement;
  }

  /**
   * Everything needed to diagnose except VALUES: `exception.message`, `cause.message`, `cause.detail`
   * and `cause.where` echo bound parameters and row data (hashes, tokens, personal data), so none of
   * them is logged. The SQL keeps its `$n` placeholders; only the parameter count is kept.
   */
  private describe(correlationId: string, exception: DrizzleQueryError): string {
    const cause = (exception.cause ?? {}) as Record<string, unknown>;
    const metadata = ['code', 'schema', 'table', 'column', 'constraint', 'routine']
      .filter((key) => typeof cause[key] === 'string')
      .map((key) => `${key}=${String(cause[key])}`);

    return [
      `[${correlationId}] database error`,
      ...metadata,
      `params=${exception.params?.length ?? 0}`,
      `query=${exception.query}`,
    ].join(' ');
  }

  /**
   * The stack minus its message lines: the message embeds the parameter values and may span several
   * lines, so it is cut out by content before keeping only the frame lines.
   */
  private frames(exception: DrizzleQueryError): string {
    const withoutMessage = (exception.stack ?? '').replace(exception.message, '');
    return withoutMessage
      .split('\n')
      .filter((line) => /^\s+at /.test(line))
      .join('\n');
  }

  /** A request context is open for every HTTP request; a job or a boot task has none. */
  private resolveCorrelationId(): string {
    try {
      return RequestContext.correlationId;
    } catch {
      return randomUUID();
    }
  }
}
