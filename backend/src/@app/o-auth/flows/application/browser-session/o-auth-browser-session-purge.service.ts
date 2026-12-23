import { type OAuthRawSqlConnection } from '@app/o-auth/shared/index.js';
import { DRIZZLE_CONNECTION, WithSystemContext } from '@aurorajs.dev/core-back';
import { Inject, Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { sql } from 'drizzle-orm';
import { OAuthBrowserSessionService } from './o-auth-browser-session.service.js';

/** Sessions revoked at once, and refresh tokens held in memory. */
const BATCH_SIZE = 10;
/**
 * A hub that does not answer costs a timeout per batch: without a limit, many expired sessions
 * would keep a run going for hours. What a run does not reach waits for the next one.
 */
const REVOCATION_BUDGET_MS = 5 * 60_000;

/**
 * The daily purge of the browser sessions, at the hour of the token retention. It is apart from
 * `TokenRetentionService` because it needs the issuer, which `shared/` cannot import, and because
 * a request to the hub must not run inside the transaction of that purge.
 *
 * Multi-instance safe without that transaction: the claim revokes the rows that it takes and skips
 * the rows that another instance is taking, so one instance revokes each session.
 */
@Injectable()
export class OAuthBrowserSessionPurgeService {
  private readonly logger = new Logger(OAuthBrowserSessionPurgeService.name);

  constructor(
    @Inject(DRIZZLE_CONNECTION) private readonly db: OAuthRawSqlConnection,
    private readonly sessionService: OAuthBrowserSessionService,
  ) {}

  @Cron('0 3 * * *', { name: 'browser-session-purge', timeZone: 'UTC' })
  @WithSystemContext('o-auth.browser-session-purge')
  async purge(): Promise<{ ended: number; expired: number }> {
    // Sessions that ended revoked their tokens when they ended.
    const ended =
      (await this.db.execute(sql`DELETE FROM o_auth_browser_session WHERE is_revoked = true`))
        .rowCount ?? 0;

    const deadline = Date.now() + REVOCATION_BUDGET_MS;
    let expired = 0;
    while (Date.now() < deadline) {
      const { rows } = await this.db.execute<{
        id: string;
        refreshToken: string;
        impersonationAccessToken: string | null;
      }>(sql`
        UPDATE o_auth_browser_session SET is_revoked = true
        WHERE id IN (
          SELECT id FROM o_auth_browser_session
          WHERE is_revoked = false AND expires_at < now()
          LIMIT ${sql.raw(String(BATCH_SIZE))} FOR UPDATE SKIP LOCKED
        )
        RETURNING id, refresh_token AS "refreshToken",
          impersonation_access_token AS "impersonationAccessToken"
      `);
      if (rows.length === 0) break;

      await Promise.all(rows.map((row) => this.sessionService.revokeTokens(row)));
      const ids = sql.join(
        rows.map((row) => sql`${row.id}`),
        sql`, `,
      );
      await this.db.execute(sql`DELETE FROM o_auth_browser_session WHERE id IN (${ids})`);
      expired += rows.length;
    }

    this.logger.log(`Browser session purge: ${ended} ended, ${expired} expired rows deleted.`);
    return { ended, expired };
  }
}
