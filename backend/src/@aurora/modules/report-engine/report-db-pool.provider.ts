import type { Provider } from '@nestjs/common';
import { InternalServerErrorException } from '@nestjs/common';
import { Sequelize } from 'sequelize-typescript';

import { REPORT_DB_POOL } from './report-db-pool.token';

/**
 * Creates the read-only Sequelize connection pool for report execution.
 *
 * Reads credentials from environment variables. In non-production environments,
 * the main DB credentials are used as a DEV FALLBACK when `REPORTS_DB_USER` is
 * unset, so the application still boots without a dedicated read-only role.
 *
 * Design D4 (fail-closed): in production, a missing `REPORTS_DB_USER` is a BOOT
 * FAILURE, not a silent fallback — running the report engine against the main
 * write-capable connection with no read-only safety net is unacceptable in prod.
 *
 * Environment variables (document in `cliter/reporting/CONTEXT.md`):
 *   REPORTS_DB_USER     — read-only PostgreSQL role (SOPS-managed in prod)
 *   REPORTS_DB_PASSWORD — password for the read-only role (SOPS-managed in prod)
 *   REPORTS_DB_HOST     — DB host; falls back to DB_HOST or 'localhost'
 *   REPORTS_DB_NAME     — DB name; falls back to DB_DATABASE or 'aurora'
 *   REPORTS_DB_PORT     — DB port; falls back to DB_PORT or 5432
 *
 * HR-PORTS-001 COMPLY: no imports from @app or @api.
 *
 * @rule BR-REPORT (read-only-pool-preflight — design D4)
 */
export const reportDbPoolProvider: Provider = {
  provide: REPORT_DB_POOL,
  useFactory: (): Sequelize => {
    const reportsDbUser = process.env['REPORTS_DB_USER'];

    // Fail closed: production MUST NOT fall back to the main write-capable
    // credentials. Same NODE_ENV gate used by bootstrapSeederIsEnabled() /
    // main.ts / the iam+o-auth bootstrap seeders — this codebase's established
    // convention for "dev-only fallback, refused in production".
    if (!reportsDbUser && process.env['NODE_ENV'] === 'production') {
      throw new InternalServerErrorException(
        '[reportDbPoolProvider] REPORTS_DB_USER is not set. In production, a dedicated ' +
          'read-only database role is MANDATORY (design D4: fail closed if it can write). ' +
          'Provision the role and set REPORTS_DB_USER / REPORTS_DB_PASSWORD via SOPS before booting.',
      );
    }

    const username = reportsDbUser ?? process.env['DB_USERNAME'] ?? 'postgres';
    const password = process.env['REPORTS_DB_PASSWORD'] ?? process.env['DB_PASSWORD'] ?? '';
    const host = process.env['REPORTS_DB_HOST'] ?? process.env['DB_HOST'] ?? 'localhost';
    const database = process.env['REPORTS_DB_NAME'] ?? process.env['DB_DATABASE'] ?? 'aurora';
    const port = parseInt(process.env['REPORTS_DB_PORT'] ?? process.env['DB_PORT'] ?? '5432', 10);

    return new Sequelize({
      dialect: 'postgres',
      host,
      port,
      username,
      password,
      database,
      logging: false,
      pool: {
        max: 5,
        min: 1,
        acquire: 30000,
        idle: 10000,
      },
    });
  },
};
