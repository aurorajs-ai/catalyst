import type { Provider } from '@nestjs/common';
import { InternalServerErrorException } from '@nestjs/common';
import { Pool } from 'pg';

import { REPORT_DB_POOL } from './report-db-pool.token.js';

/**
 * Creates the read-only `pg.Pool` connection pool for report execution.
 *
 * F3 cutover (design decision): the report-engine does NOT go through the
 * Drizzle aggregation port — it talks to its OWN independent connection via
 * the raw `pg` client (D3c). The incumbent built its own read-only Sequelize
 * pool for the exact same reason (separate credentials from the main app
 * connection); this factory preserves that shape 1:1, only swapping the
 * underlying client library.
 *
 * Reads credentials from environment variables. In non-production environments,
 * the main DB credentials are used as a DEV FALLBACK when `REPORTS_DATABASE_USER` is
 * unset, so the application still boots without a dedicated read-only role.
 *
 * Design D4 (fail-closed): in production, a missing `REPORTS_DATABASE_USER` is a BOOT
 * FAILURE, not a silent fallback — running the report engine against the main
 * write-capable connection with no read-only safety net is unacceptable in prod.
 *
 * Environment variables (document in `blueprint/reporting/CONTEXT.md`):
 *   REPORTS_DATABASE_USER     — read-only PostgreSQL role (SOPS-managed in prod)
 *   REPORTS_DATABASE_PASSWORD — password for the read-only role (SOPS-managed in prod)
 *   REPORTS_DATABASE_HOST     — DB host; falls back to DATABASE_HOST or 'localhost'
 *   REPORTS_DATABASE_SCHEMA     — DB name; falls back to DATABASE_SCHEMA (the DB name) or 'aurora'
 *   REPORTS_DATABASE_PORT     — DB port; falls back to DATABASE_PORT or 5432
 *
 * HR-PORTS-001 COMPLY: no imports from @app or @api.
 *
 * @rule BR-REPORT (read-only-pool-preflight — design D4)
 */
export const reportDbPoolProvider: Provider = {
  provide: REPORT_DB_POOL,
  useFactory: (): Pool => {
    const reportsDbUser = process.env['REPORTS_DATABASE_USER'];

    // Fail closed: production MUST NOT fall back to the main write-capable
    // credentials. Same NODE_ENV gate used by bootstrapSeederIsEnabled() /
    // main.ts / the iam+o-auth bootstrap seeders — this codebase's established
    // convention for "dev-only fallback, refused in production".
    if (!reportsDbUser && process.env['NODE_ENV'] === 'production') {
      throw new InternalServerErrorException(
        '[reportDbPoolProvider] REPORTS_DATABASE_USER is not set. In production, a dedicated ' +
          'read-only database role is MANDATORY (design D4: fail closed if it can write). ' +
          'Provision the role and set REPORTS_DATABASE_USER / REPORTS_DATABASE_PASSWORD via SOPS before booting.',
      );
    }

    const username = reportsDbUser ?? process.env['DATABASE_USER'] ?? 'postgres';
    const password = process.env['REPORTS_DATABASE_PASSWORD'] ?? process.env['DATABASE_PASSWORD'] ?? '';
    const host = process.env['REPORTS_DATABASE_HOST'] ?? process.env['DATABASE_HOST'] ?? 'localhost';
    const database = process.env['REPORTS_DATABASE_SCHEMA'] ?? process.env['DATABASE_SCHEMA'] ?? 'aurora';
    const port = parseInt(
      process.env['REPORTS_DATABASE_PORT'] ?? process.env['DATABASE_PORT'] ?? '5432',
      10,
    );

    // pg.Pool has no `min` pool-size option (Sequelize's `pool.min`) — clients
    // are created lazily on demand up to `max`; omitting it is behavior-neutral.
    // acquire (ms to wait for a free connection) -> connectionTimeoutMillis.
    // idle (ms before an idle client is closed) -> idleTimeoutMillis.
    return new Pool({
      host,
      port,
      user: username,
      password,
      database,
      max: 5,
      connectionTimeoutMillis: 30000,
      idleTimeoutMillis: 10000,
    });
  },
};
