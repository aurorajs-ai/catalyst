/**
 * @aurora-catalyst-generated
 * @source blueprint/o-auth/browser-session.module.yaml
 */
import {
  OAuthBrowserSession,
  OAuthCreateBrowserSessionInput,
  OAuthUpdateBrowserSessionByIdInput,
  OAuthUpdateBrowserSessionsInput,
} from '@api/graphql.js';
import { oAuthBrowserSessionTable } from '@app/o-auth/browser-session/infrastructure/drizzle/o-auth-drizzle-browser-session.schema.js';
import {
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';
import { and, eq, isNull, lte, or, sql } from 'drizzle-orm';

@Injectable()
export class OAuthDrizzleBrowserSessionRepository extends DrizzleCatalystRepository<
  typeof oAuthBrowserSessionTable.$inferSelect,
  OAuthBrowserSession,
  OAuthCreateBrowserSessionInput,
  OAuthUpdateBrowserSessionByIdInput,
  OAuthUpdateBrowserSessionsInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
  ) {
    super();
    this.table = oAuthBrowserSessionTable;
    this.queryKey = 'oAuthBrowserSession';
    this.aggregateName = 'OAuthBrowserSession';
  }

  /**
   * Takes the renewal lease of a session with one conditional `UPDATE`, so that exactly one
   * request of all instances wins it. The times are those of the database, the one clock that the
   * instances share. Returns the row as the winner must use it (another renewal can have finished
   * since it was read), or null when the lease is held or the session is revoked.
   *
   * Manually maintained.
   */
  async claimRenewalLease(
    id: string,
    leaseMs: number,
  ): Promise<typeof oAuthBrowserSessionTable.$inferSelect | null> {
    const { renewalLeaseExpiresAt, isRevoked } = oAuthBrowserSessionTable;
    const claimed = (await this.db
      .update(oAuthBrowserSessionTable)
      .set({ renewalLeaseExpiresAt: sql`now() + make_interval(secs => ${leaseMs / 1000})` })
      .where(
        and(
          eq(oAuthBrowserSessionTable.id, id),
          eq(isRevoked, false),
          or(isNull(renewalLeaseExpiresAt), lte(renewalLeaseExpiresAt, sql`now()`)),
        ),
      )
      .returning()) as Array<typeof oAuthBrowserSessionTable.$inferSelect>;

    return claimed[0] ?? null;
  }

  /**
   * Changes the identity of a session with one conditional `UPDATE`: it writes only while the
   * session is still under the identity key that the caller read, so of several concurrent changes
   * one happens. Returns the new row, or null when the session moved on or is revoked. The token
   * arrives already encrypted.
   *
   * Manually maintained.
   */
  async replaceIdentity(
    id: string,
    identityKey: string,
    values: Pick<
      typeof oAuthBrowserSessionTable.$inferInsert,
      | 'identityKey'
      | 'impersonatedAccountId'
      | 'impersonationAccessToken'
      | 'impersonationExpiresAt'
    >,
  ): Promise<typeof oAuthBrowserSessionTable.$inferSelect | null> {
    const replaced = (await this.db
      .update(oAuthBrowserSessionTable)
      .set({ ...values, updatedAt: sql`now()` })
      .where(
        and(
          eq(oAuthBrowserSessionTable.id, id),
          eq(oAuthBrowserSessionTable.identityKey, identityKey),
          eq(oAuthBrowserSessionTable.isRevoked, false),
        ),
      )
      .returning()) as Array<typeof oAuthBrowserSessionTable.$inferSelect>;

    return replaced[0] ?? null;
  }
}
