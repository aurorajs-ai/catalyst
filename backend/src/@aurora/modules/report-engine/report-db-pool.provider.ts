import type { Provider } from '@nestjs/common';
import { Sequelize } from 'sequelize-typescript';

import { REPORT_DB_POOL } from './report-db-pool.token';

/**
 * Creates the read-only Sequelize connection pool for report execution.
 *
 * Reads credentials from environment variables. All five vars have sensible
 * fallbacks so the application still boots in development without a dedicated
 * read-only role (the main DB credentials are used as a fallback — operators
 * MUST set `REPORTS_DB_USER` / `REPORTS_DB_PASSWORD` in production via SOPS).
 *
 * Environment variables (document in `cliter/reporting/CONTEXT.md`):
 *   REPORTS_DB_USER     — read-only PostgreSQL role (SOPS-managed in prod)
 *   REPORTS_DB_PASSWORD — password for the read-only role (SOPS-managed in prod)
 *   REPORTS_DB_HOST     — DB host; falls back to DB_HOST or 'localhost'
 *   REPORTS_DB_NAME     — DB name; falls back to DB_DATABASE or 'aurora'
 *   REPORTS_DB_PORT     — DB port; falls back to DB_PORT or 5432
 *
 * HR-PORTS-001 COMPLY: no imports from @app or @api.
 */
export const reportDbPoolProvider: Provider = {
  provide: REPORT_DB_POOL,
  useFactory: (): Sequelize => {
    const username = process.env['REPORTS_DB_USER'] ?? process.env['DB_USERNAME'] ?? 'postgres';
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
