import { type OAuthRawSqlConnection } from '@app/o-auth/shared/index.js';
import { DRIZZLE_CONNECTION } from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';
import { sql } from 'drizzle-orm';

/**
 * Ends every session of a set of accounts: their access tokens, the refresh tokens paired with
 * those access tokens, their hub sessions, and the authorization codes not exchanged yet, which would
 * otherwise open a new session. One transaction, so a failure leaves no half-revoked account.
 * Idempotent: rows already revoked stay revoked.
 *
 * Raw SQL because the updates are filtered by account (refresh rows carry no account id and
 * are reached through their access rows) and must share one transaction, which the per-table
 * repositories cannot do.
 */
@Injectable()
export class OAuthRevokeAccountSessionsService {
  constructor(@Inject(DRIZZLE_CONNECTION) private readonly db: OAuthRawSqlConnection) {}

  async main(accountIds: string[]): Promise<void> {
    if (accountIds.length === 0) return;

    const ids = sql.join(
      accountIds.map((id) => sql`${id}`),
      sql`, `,
    );

    await this.db.transaction(async (tx) => {
      // First on purpose: it locks the code rows, so a concurrent exchange waits and then finds its
      // code spent, and the tokens of an exchange that already finished fall in the updates below.
      await tx.execute(
        sql`UPDATE o_auth_authorization_code SET is_used = true WHERE account_id IN (${ids})`,
      );
      await tx.execute(
        sql`UPDATE o_auth_refresh_token SET is_revoked = true WHERE access_token_id IN (SELECT id FROM o_auth_access_token WHERE account_id IN (${ids}))`,
      );
      await tx.execute(
        sql`UPDATE o_auth_access_token SET is_revoked = true WHERE account_id IN (${ids})`,
      );
      await tx.execute(
        sql`UPDATE o_auth_session SET is_revoked = true WHERE account_id IN (${ids})`,
      );
    });
  }
}
