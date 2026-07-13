import { GapFinderFindCompanyByIdHandler } from '@app/gap-finder/company';
import {
  buildAssetId,
  SourceDownError,
  SourceNotFoundError,
  SourceRateLimitedError,
} from '@app/gap-finder/sources/domain';
import {
  GAP_FINDER_PROFILE_PROVIDER,
  ProfileProvider,
} from '@app/gap-finder/sources/infrastructure/ports';
import { DRIZZLE_CONNECTION, HandlerMeta } from '@aurorajs.dev/core-back';
import {
  BadRequestException,
  Inject,
  Injectable,
  ServiceUnavailableException,
} from '@nestjs/common';
import { roundToScale } from '../domain/evaluators';
import { RecordDecisionInput, RecordDecisionResponse } from '../domain/judgment.types';
import { RecordDiscardHandler } from './discard/record-discard.handler';
import { RecordEnterHandler } from './enter/record-enter.handler';
import { RecordWaitHandler } from './wait/record-wait.handler';

/**
 * Minimal transaction-opening surface of the Drizzle connection this handler needs (kept
 * structural so unit tests mock it without a live Postgres — calque `HubTransactionalConnection`,
 * `@app/hub/app/application/create/hub-create-app.handler.ts`).
 */
interface JudgmentTransactionalConnection {
  transaction<T>(callback: (tx: unknown) => Promise<T>): Promise<T>;
}

/**
 * Composite handler (design D2, HR-FLOWS-001) fronting `gapFinderRecordDecision`: validates the
 * polymorphic input's per-outcome invariants, resolves `priceAtDecision` server-side (design D5)
 * BEFORE opening any transaction, then opens ONE Drizzle transaction and dispatches to the
 * outcome's sub-handler with the transaction threaded via `handlerMeta.repositoryOptions.transaction`
 * (design D2 "hallazgo clave" — `DrizzleBaseRepository.getConnection()` resolves
 * `repositoryOptions.transaction ?? this.db`). Transports (resolvers) MUST NOT replicate this
 * dispatch — see `catalyst-handler-composer` "Composite handlers".
 */
@Injectable()
export class RecordDecisionHandler {
  constructor(
    @Inject(GAP_FINDER_PROFILE_PROVIDER)
    private readonly profileProvider: ProfileProvider,
    @Inject(DRIZZLE_CONNECTION)
    private readonly db: JudgmentTransactionalConnection,
    private readonly findCompanyByIdHandler: GapFinderFindCompanyByIdHandler,
    private readonly discardHandler: RecordDiscardHandler,
    private readonly waitHandler: RecordWaitHandler,
    private readonly enterHandler: RecordEnterHandler,
  ) {}

  async main(
    input: RecordDecisionInput,
    handlerMeta?: HandlerMeta,
  ): Promise<RecordDecisionResponse> {
    this.assertValidInput(input);

    const priceAtDecision = await this.resolvePriceAtDecision(input.companyId, handlerMeta);

    return await this.db.transaction(async (t) => {
      const txMeta: HandlerMeta = {
        ...handlerMeta,
        timezone: handlerMeta?.timezone ?? process.env.TZ,
        repositoryOptions: {
          ...handlerMeta?.repositoryOptions,
          transaction: t,
        },
      };

      switch (input.outcome) {
        case 'DISCARD':
          return await this.discardHandler.main(input, priceAtDecision, txMeta);
        case 'WAIT':
          return await this.waitHandler.main(input, priceAtDecision, txMeta);
        case 'ENTER':
          return await this.enterHandler.main(input, priceAtDecision, txMeta);
      }
    });
  }

  /**
   * `priceAtDecision` (BR-GAPFINDER-001, design D5) is resolved server-side from the SAME live
   * source the engine uses (`ProfileProvider.getProfile().price`), at the exact instant of
   * recording — never copied from the (possibly stale) report. A down/rate-limited source, or a
   * profile with no `price`, fails the mutation honestly (503) BEFORE any write is attempted.
   * Rounded to the `decimal[12,4]` scale of `decision.priceAtDecision` (judgment-day F1 fix):
   * the FieldSchema decimal handler validates the digit count of `toString()` WITHOUT rounding,
   * so an unrounded live price (more than 4 decimals) would throw "exceeds scale" deep inside the
   * transaction — round BEFORE it is ever assigned to the payload, same as `computeRealizedPnl`.
   */
  private async resolvePriceAtDecision(
    companyId: string,
    handlerMeta?: HandlerMeta,
  ): Promise<number> {
    const company = await this.findCompanyByIdHandler.main(companyId, undefined, handlerMeta);

    let price: number | undefined;
    try {
      const profile = await this.profileProvider.getProfile(
        buildAssetId({ ticker: company.ticker }),
      );
      price = profile.price;
    } catch (error) {
      throw this.mapSourceError(error, company.ticker);
    }

    if (price === undefined || price === null) {
      throw new ServiceUnavailableException({
        message: `Live price source returned no price for ticker "${company.ticker}"; cannot resolve priceAtDecision.`,
        translation: 'gapFinder.error.judgmentPriceUnavailable',
        placeholders: { ticker: company.ticker },
      });
    }

    return roundToScale(price, 4);
  }

  private mapSourceError(error: unknown, ticker: string): Error {
    if (
      error instanceof SourceDownError ||
      error instanceof SourceRateLimitedError ||
      error instanceof SourceNotFoundError
    ) {
      return new ServiceUnavailableException({
        message: `Live price source is unavailable for ticker "${ticker}"; cannot resolve priceAtDecision.`,
        translation: 'gapFinder.error.judgmentPriceSourceUnavailable',
        placeholders: { ticker },
      });
    }

    return error instanceof Error
      ? error
      : new Error('Unexpected non-Error thrown while resolving priceAtDecision');
  }

  /**
   * Cross-field invariants the generated `decision` FieldSchema CANNOT express (discardCategory,
   * waitKind, range, and the enter price/quantity are all `nullable: true` at the schema level —
   * the enforcement is "convention of data" per the YAML, i.e. THIS composite's job). `comment` /
   * `studyId` / `companyId` / `priceAtDecision` nullability is BR-GAPFINDER-001's job, enforced by
   * the generated create handler's `@ApplySchema` inside the sub-handler — not duplicated here.
   */
  private assertValidInput(input: RecordDecisionInput): void {
    const isPlainObject = input !== null && typeof input === 'object' && !Array.isArray(input);

    if (!isPlainObject) {
      throw new BadRequestException({
        message: 'payload must be an object with at least studyId, companyId, comment and outcome',
        translation: 'gapFinder.error.judgmentInvalidPayload',
      });
    }

    switch (input.outcome) {
      case 'DISCARD':
        if (!input.discardCategory) {
          throw new BadRequestException({
            message: 'discardCategory is required when outcome is DISCARD',
            translation: 'gapFinder.error.judgmentDiscardCategoryRequired',
          });
        }
        return;

      case 'WAIT':
        if (!input.waitKind) {
          throw new BadRequestException({
            message: 'waitKind is required when outcome is WAIT',
            translation: 'gapFinder.error.judgmentWaitKindRequired',
          });
        }
        if (
          input.waitKind === 'VALUATION' &&
          !(
            input.interestPriceLow !== undefined &&
            input.interestPriceHigh !== undefined &&
            input.interestPriceLow < input.interestPriceHigh
          )
        ) {
          throw new BadRequestException({
            message: 'a VALUATION wait requires interestPriceLow < interestPriceHigh',
            translation: 'gapFinder.error.judgmentInterestRangeInvalid',
          });
        }
        return;

      case 'ENTER':
        if (!(input.entryPrice > 0)) {
          throw new BadRequestException({
            message: 'entryPrice must be greater than 0 when outcome is ENTER',
            translation: 'gapFinder.error.judgmentEntryPriceInvalid',
          });
        }
        if (!(input.quantity > 0)) {
          throw new BadRequestException({
            message: 'quantity must be greater than 0 when outcome is ENTER',
            translation: 'gapFinder.error.judgmentQuantityInvalid',
          });
        }
        return;

      default:
        throw new BadRequestException({
          message: 'outcome must be one of DISCARD, WAIT, ENTER',
          translation: 'gapFinder.error.judgmentOutcomeInvalid',
        });
    }
  }
}
