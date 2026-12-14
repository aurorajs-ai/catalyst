import { DRIZZLE_CONNECTION, WithSystemContext } from '@aurorajs.dev/core-back';
import { Inject, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Cron } from '@nestjs/schedule';
import { sql, type SQL } from 'drizzle-orm';

const DAY_MS = 24 * 60 * 60 * 1000;
const DEFAULT_ACCESS_RETENTION_DAYS = 7;
const DEFAULT_REFRESH_RETENTION_DAYS = 7;
const DEFAULT_SESSION_RETENTION_DAYS = 7;
const DEFAULT_CREDENTIAL_RETENTION_DAYS = 90;

/**
 * PostgreSQL advisory lock ID reserved exclusively for TokenRetentionService.
 * If more distributed crons are added in the future, centralize them in a
 * `@aurora/modules/scheduling/advisory-locks.ts` registry.
 */
const TOKEN_RETENTION_LOCK_ID = 982374871;

/**
 * Minimal raw-SQL execution surface this service needs from the Drizzle
 * connection (design D3c): `execute` runs parameterized SQL (advisory locks and
 * counted DELETEs are not expressible via the query builder) and `transaction`
 * scopes the lock + the four DELETEs atomically. `rowCount` is pg's affected-row
 * count on DELETE. Kept structural so unit tests mock it without a live Postgres.
 */
export interface OAuthRawSqlConnection {
  execute<TRow extends Record<string, unknown> = Record<string, unknown>>(
    query: SQL,
  ): Promise<{ rows: TRow[]; rowCount?: number | null }>;
  transaction<T>(callback: (tx: OAuthRawSqlConnection) => Promise<T>): Promise<T>;
}

/**
 * Daily scheduled task (03:00 UTC) that purges expired tokens, expired hub sessions and old
 * credential audit rows from the database. Retention windows are configurable via env vars:
 *   - OAUTH_ACCESS_TOKEN_RETENTION_DAYS (default 7), measured from `expiresAt`; a row a refresh
 *     token still references is never purged (the refresh grant needs it)
 *   - OAUTH_REFRESH_TOKEN_RETENTION_DAYS (default 7), measured from `expiresAt`; purged first
 *   - OAUTH_SESSION_RETENTION_DAYS (default 7), measured from `expiresAt`
 *   - OAUTH_CREDENTIAL_RETENTION_DAYS (default 90), measured from `createdAt`
 *
 * Runs regardless of OAUTH_STRATEGY: even consumer-mode deploys benefit from purging
 * their AuroraHubConsumerAdapter's cache-derived access tokens (though those rows are
 * created upstream, not here — so the cron is mostly a no-op in pure consumer mode).
 *
 * Multi-instance safe: wraps the purge in ONE Drizzle transaction and acquires a
 * `pg_try_advisory_xact_lock` on entry. Only one instance per tick obtains the lock;
 * the rest skip silently. PostgreSQL releases the lock automatically on COMMIT or
 * ROLLBACK — and on connection close if the process dies mid-purge — so no manual
 * unlock or TTL cleanup is needed. Bonus: the 4 DELETEs are atomic; if one fails,
 * all roll back and the next tick (24h later) re-attempts cleanly.
 */
@Injectable()
export class TokenRetentionService {
  private readonly logger = new Logger(TokenRetentionService.name);
  private readonly accessRetentionDays: number;
  private readonly refreshRetentionDays: number;
  private readonly sessionRetentionDays: number;
  private readonly credentialRetentionDays: number;

  constructor(
    configService: ConfigService,
    @Inject(DRIZZLE_CONNECTION) private readonly db: OAuthRawSqlConnection,
  ) {
    this.accessRetentionDays = Number(
      configService.get<string | number>(
        'OAUTH_ACCESS_TOKEN_RETENTION_DAYS',
        DEFAULT_ACCESS_RETENTION_DAYS,
      ),
    );
    this.refreshRetentionDays = Number(
      configService.get<string | number>(
        'OAUTH_REFRESH_TOKEN_RETENTION_DAYS',
        DEFAULT_REFRESH_RETENTION_DAYS,
      ),
    );
    this.sessionRetentionDays = Number(
      configService.get<string | number>(
        'OAUTH_SESSION_RETENTION_DAYS',
        DEFAULT_SESSION_RETENTION_DAYS,
      ),
    );
    this.credentialRetentionDays = Number(
      configService.get<string | number>(
        'OAUTH_CREDENTIAL_RETENTION_DAYS',
        DEFAULT_CREDENTIAL_RETENTION_DAYS,
      ),
    );
  }

  @Cron('0 3 * * *', { name: 'token-retention', timeZone: 'UTC' })
  @WithSystemContext('o-auth.token-retention')
  async purge(): Promise<{
    access: number;
    refresh: number;
    session: number;
    credential: number;
  } | null> {
    return this.db.transaction(async (tx) => {
      const lockResult = await tx.execute<{ acquired: boolean }>(
        sql`SELECT pg_try_advisory_xact_lock(${TOKEN_RETENTION_LOCK_ID}) AS acquired`,
      );
      const acquired = lockResult.rows[0]?.acquired ?? false;

      if (!acquired) {
        this.logger.debug('Token retention skipped: another instance holds the advisory lock.');
        return null;
      }

      const now = Date.now();
      const accessCutoff = new Date(now - this.accessRetentionDays * DAY_MS).toISOString();
      const refreshCutoff = new Date(now - this.refreshRetentionDays * DAY_MS).toISOString();
      const sessionCutoff = new Date(now - this.sessionRetentionDays * DAY_MS).toISOString();
      const credentialCutoff = new Date(now - this.credentialRetentionDays * DAY_MS).toISOString();

      // Raw parameterized DELETEs on the physical tables (D3c). Hard delete —
      // same semantics as the incumbent's `destroy({ force: true })`.
      // Refresh runs FIRST: the refresh grant needs the paired access row, so an
      // access row is kept while any refresh row still references it. The refresh
      // token outlives the access token (30 d vs 1 h), so without the guard an
      // idle user would get `invalid_grant` once the access row aged out.
      const refresh =
        (
          await tx.execute(
            sql`DELETE FROM o_auth_refresh_token WHERE expires_at < ${refreshCutoff}`,
          )
        ).rowCount ?? 0;
      const access =
        (
          await tx.execute(sql`
            DELETE FROM o_auth_access_token
            WHERE expires_at < ${accessCutoff}
              AND NOT EXISTS (
                SELECT 1 FROM o_auth_refresh_token r
                WHERE r.access_token_id = o_auth_access_token.id
              )
          `)
        ).rowCount ?? 0;
      const session =
        (await tx.execute(sql`DELETE FROM o_auth_session WHERE expires_at < ${sessionCutoff}`))
          .rowCount ?? 0;
      const credential =
        (
          await tx.execute(
            sql`DELETE FROM o_auth_credential WHERE created_at < ${credentialCutoff}`,
          )
        ).rowCount ?? 0;

      this.logger.log(
        `Token retention purge: ${access} access, ${refresh} refresh, ${session} session, ${credential} credential rows deleted.`,
      );

      return { access, refresh, session, credential };
    });
  }
}
