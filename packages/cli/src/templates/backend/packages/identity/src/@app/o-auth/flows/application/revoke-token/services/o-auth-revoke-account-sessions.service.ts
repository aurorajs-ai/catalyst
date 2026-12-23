import { type OAuthRawSqlConnection } from '@app/o-auth/shared/index.js';
import { DRIZZLE_CONNECTION, type RepositoryOptions } from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';
import { sql } from 'drizzle-orm';

/**
 * Ends every session of a set of accounts: their access tokens, the refresh tokens paired with
 * those access tokens, their hub sessions, their browser sessions, and the authorization codes not
 * exchanged yet, which would otherwise open a new session. A browser session of an operator who
 * impersonates one of the accounts is not ended: it returns to the operator under a new identity
 * key. One transaction, so a failure leaves no half-revoked account: the caller's when it hands one
 * over, its own otherwise.
 * Idempotent: rows already revoked stay revoked.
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
  constructor(@Inject(DRIZZLE_CONNECTION) private readonly db: OAuthRawSqlConnection) {}

  /**
   * @rule BR-IAM-ACCOUNT-016 — a deactivation or a password change ends every session of the
   * account.
   * @rule BR-IAM-ACCOUNT-025 — the browser sessions and the impersonation tokens included.
   */
  async main(accountIds: string[], options?: RepositoryOptions): Promise<void> {
    if (accountIds.length === 0) return;

    const ids = sql.join(
      accountIds.map((id) => sql`${id}`),
      sql`, `,
    );

    const revoke = async (tx: Pick<OAuthRawSqlConnection, 'execute'>): Promise<void> => {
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
      // An impersonation token belongs to the target: only its audit row names the operator.
      await tx.execute(
        sql`UPDATE o_auth_access_token SET is_revoked = true WHERE id IN (SELECT access_token_id FROM o_auth_credential WHERE impersonator_account_id IN (${ids}))`,
      );
      await tx.execute(
        sql`UPDATE o_auth_session SET is_revoked = true WHERE account_id IN (${ids})`,
      );
      await tx.execute(
        sql`UPDATE o_auth_browser_session SET is_revoked = true WHERE account_id IN (${ids})`,
      );
      // The impersonation token is revoked above, with the access tokens of the account. Two
      // random UUIDs give each row its own identity key.
      await tx.execute(
        sql`UPDATE o_auth_browser_session SET impersonated_account_id = NULL, impersonation_access_token = NULL, impersonation_expires_at = NULL, identity_key = replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '') WHERE impersonated_account_id IN (${ids})`,
      );
    };

    const callerTx = options?.transaction as OAuthRawSqlConnection | undefined;
    await (callerTx ? revoke(callerTx) : this.db.transaction(revoke));
  }
}
