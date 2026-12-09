/**
 * DI token for the read-only `pg.Pool` connection pool used by the report engine.
 *
 * The pool is provided by `report-db-pool.provider.ts` and injected into
 * `ReportQueryBuilder` and `ReportPreflightService`.
 *
 * Credentials are read from environment variables (documented in
 * `blueprint/reporting/CONTEXT.md`):
 *   REPORTS_DATABASE_USER     — read-only PostgreSQL role name
 *   REPORTS_DATABASE_PASSWORD — password for that role (managed via SOPS)
 *   REPORTS_DATABASE_HOST     — database host (falls back to DATABASE_HOST)
 *   REPORTS_DATABASE_SCHEMA     — database name (falls back to DATABASE_SCHEMA)
 *   REPORTS_DATABASE_PORT     — port (falls back to DATABASE_PORT, then 5432)
 *
 * HR-PORTS-001 COMPLY: no imports from @app or @api.
 */
export const REPORT_DB_POOL = 'REPORT_DB_POOL' as const;
