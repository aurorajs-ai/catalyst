import {
  SourceDownError,
  SourceNotFoundError,
  SourceRateLimitedError,
} from '@app/gap-finder/sources/domain';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import {
  BadRequestException,
  HttpException,
  HttpStatus,
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { IngestionSummary, IngestTickerInput } from './ingestion-response.types';
import { IngestionService } from './ingestion.service';

/**
 * Composite handler fronting the ingestion flow (HR-FLOWS-001): validates the transport-agnostic
 * input, delegates the business flow to `IngestionService`, and translates the typed source
 * errors into HTTP semantics. Transports (REST controller today, GraphQL when the UI demands it)
 * stay parse-only and MUST NOT replicate any of this.
 */
@Injectable()
export class IngestTickerHandler {
  constructor(private readonly ingestionService: IngestionService) {}

  async main(input: IngestTickerInput, handlerMeta?: HandlerMeta): Promise<IngestionSummary> {
    this.assertValidInput(input);

    try {
      return await this.ingestionService.ingestTicker(input, handlerMeta);
    } catch (error) {
      if (error instanceof SourceDownError) {
        throw new ServiceUnavailableException({
          message: `Source "${error.sourceId}" is down or unconfigured`,
          translation: 'gapFinder.error.ingestionSourceDown',
          placeholders: { sourceId: error.sourceId },
        });
      }

      if (error instanceof SourceRateLimitedError) {
        throw new HttpException(
          {
            message: `Source "${error.sourceId}" is rate-limited — retry later`,
            translation: 'gapFinder.error.ingestionSourceRateLimited',
            placeholders: { sourceId: error.sourceId },
          },
          HttpStatus.TOO_MANY_REQUESTS,
        );
      }

      if (error instanceof SourceNotFoundError) {
        throw new NotFoundException({
          message: `Ticker "${error.ticker}" not found in source "${error.sourceId}"`,
          translation: 'gapFinder.error.ingestionTickerNotFound',
          placeholders: { ticker: error.ticker, sourceId: error.sourceId },
        });
      }

      throw error;
    }
  }

  /**
   * Structural payload validation (F2). The project has NO global ValidationPipe and no
   * class-validator dependency — payload validation is a handler concern in this codebase
   * (`@ApplySchema`/FieldSchema for aggregates; hand-rolled here for the flow input), so a
   * malformed body must surface as 400 from HERE, never as a TypeError-turned-500 downstream.
   */
  private assertValidInput(input: IngestTickerInput): void {
    if (typeof input.ticker !== 'string' || input.ticker.trim().length === 0) {
      throw new BadRequestException({
        message: 'ticker must be a non-empty string',
        translation: 'gapFinder.error.ingestionTickerRequired',
      });
    }

    if (input.force !== undefined && typeof input.force !== 'boolean') {
      throw new BadRequestException({
        message: 'force must be a boolean',
        translation: 'gapFinder.error.ingestionInvalidPayload',
      });
    }

    if (input.peerOverrides !== undefined) {
      // Decision (G2): `null` (and any non-object) is an explicit 400, not treated-as-absent —
      // consistent with the strict `force` check; the guard must never TypeError into a 500.
      const isPlainObject =
        input.peerOverrides !== null &&
        typeof input.peerOverrides === 'object' &&
        !Array.isArray(input.peerOverrides);

      if (!isPlainObject) {
        throw new BadRequestException({
          message: 'peerOverrides must be an object with optional add/remove string arrays',
          translation: 'gapFinder.error.ingestionInvalidPayload',
        });
      }

      for (const key of ['add', 'remove'] as const) {
        const list = input.peerOverrides[key];
        const isValidList =
          list === undefined ||
          (Array.isArray(list) && list.every((entry) => typeof entry === 'string'));

        if (!isValidList) {
          throw new BadRequestException({
            message: `peerOverrides.${key} must be an array of strings`,
            translation: 'gapFinder.error.ingestionInvalidPayload',
          });
        }
      }
    }
  }
}
