import { type OAuthRawSqlConnection } from '@app/o-auth/shared/index.js';
import { DRIZZLE_CONNECTION, type RepositoryOptions } from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';
import { sql } from 'drizzle-orm';
import { OAuthBrowserSessionService } from '../../browser-session/o-auth-browser-session.service.js';

/**
 * Ends every session of a set of accounts: their access tokens, the refresh tokens paired with
 * those access tokens, their hub sessions, their browser sessions, and the authorization codes not
 * exchanged yet, which would otherwise open a new session. A browser session of an operator who
 * impersonates one of the accounts is not ended: it returns to the operator under a new identity
 * key. One transaction, so a failure leaves no half-revoked account: the caller's when it hands one
 * over, its own otherwise.
 * Idempotent: rows already revoked stay revoked.
 *
 * The impersonation token of a browser session that ends here belongs to another account, so the
 * updates by account do not reach it: the browser session service revokes it, best-effort.
 *
 * In a satellite of a hub this does not run for the accounts of the hub: the hub revokes its own
 * tokens, and the browser sessions of the satellite end when their next renewal is refused.
 *
 * Raw SQL because the updates are filtered by account (refresh rows carry no account id and
 * are reached through their access rows) and must share one transaction, which the per-table
 * repositories cannot do.
 */
@Injectable()
export class OAuthRevokeAccountSessionsService {
  constructor(
    @Inject(DRIZZLE_CONNECTION) private readonly db: OAuthRawSqlConnection,
    private readonly browserSessionService: OAuthBrowserSessionService,
  ) {}

  /**
   * @rule BR-IAM-ACCOUNT-016 — a deactivation or a password change ends every session of the
   * account, the browser sessions included.
   */
  async main(accountIds: string[], options?: RepositoryOptions): Promise<void> {
    if (accountIds.length === 0) return;

    const ids = sql.join(
      accountIds.map((id) => sql`${id}`),
      sql`, `,
    );

    const revoke = async (tx: Pick<OAuthRawSqlConnection, 'execute'>) => {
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
      const { rows: endedBrowserSessions } = await tx.execute<{
        impersonationAccessToken: string | null;
      }>(
        sql`UPDATE o_auth_browser_session SET is_revoked = true WHERE account_id IN (${ids}) RETURNING impersonation_access_token AS "impersonationAccessToken"`,
      );
      // The impersonation token is revoked above, with the access tokens of the account. Two
      // random UUIDs give each row its own identity key.
      await tx.execute(
        sql`UPDATE o_auth_browser_session SET impersonated_account_id = NULL, impersonation_access_token = NULL, impersonation_expires_at = NULL, identity_key = replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '') WHERE impersonated_account_id IN (${ids})`,
      );
      return endedBrowserSessions;
    };

    const callerTx = options?.transaction as OAuthRawSqlConnection | undefined;
    const ended = await (callerTx ? revoke(callerTx) : this.db.transaction(revoke));

    // Not awaited: the revoke flow takes its own connection while the transaction of the caller is
    // still open. It never rejects.
    for (const session of ended) void this.browserSessionService.revokeImpersonation(session);
  }
}
