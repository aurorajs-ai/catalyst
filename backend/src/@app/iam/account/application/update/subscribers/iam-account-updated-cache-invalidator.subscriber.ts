// Sub-barrel import, not the '@aurora/modules' root barrel: the root barrel evaluates
// AuthenticationModule, which HR-MODGRAPH-001 requires stay a leaf. `domain/ports` is
// contracts-only (interfaces + Symbol tokens, zero side-effects).
import type { IamAccount } from '@api/graphql.js';
import {
  ACCOUNT_CACHE_INVALIDATOR,
  type IAccountCacheInvalidator,
} from '@aurora/modules/authentication/domain/ports/index.js';
import { Inject, Injectable, Logger } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';

interface IamAccountUpdatedDomainEvent {
  // `IamUpdateAccountByIdHandler` emits a single IamAccount (no `returnInputPayload`);
  // the array is the shape a bulk account update emits (none is declared in iam/account today).
  payload: IamAccount | IamAccount[];
  meta: Record<string, unknown>;
}

/**
 * Closes the gap left by `@EmitEvent('iam.account.updated')` having no listener: a role/tenant
 * scope narrowed on an account stayed effective in the JWT account cache for up to
 * `CACHE_TTL_MS` (5 min) because nothing evicted the stale entry. Evicting here forces the next
 * `LocalProviderAdapter.validate()` call for that account into a cache MISS, reloading the
 * fresh permissions immediately instead of waiting out the TTL.
 */
@Injectable()
export class IamAccountUpdatedCacheInvalidatorSubscriber {
  private readonly logger = new Logger(IamAccountUpdatedCacheInvalidatorSubscriber.name);

  constructor(
    // Cross-BC port (authentication is the supplier; this iam handler-subscriber is the
    // consumer). Provided app-wide by the @Global() BridgesModule — no module import needed here.
    @Inject(ACCOUNT_CACHE_INVALIDATOR)
    private readonly accountCacheInvalidator: IAccountCacheInvalidator,
  ) {}

  @OnEvent('iam.account.updated')
  async onAccountUpdated(event: IamAccountUpdatedDomainEvent): Promise<void> {
    const accounts = Array.isArray(event.payload) ? event.payload : [event.payload];
    const accountIds = accounts
      .map((account) => account?.id)
      .filter((id): id is string => Boolean(id));

    await Promise.all(accountIds.map((accountId) => this.invalidate(accountId)));
  }

  /** Best-effort: a cache eviction failure must never fail the triggering update. */
  private async invalidate(accountId: string): Promise<void> {
    try {
      await this.accountCacheInvalidator.invalidate(accountId);
    } catch (error) {
      this.logger.warn(
        `Failed to invalidate cached account ${accountId} after iam.account.updated: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
    }
  }
}
