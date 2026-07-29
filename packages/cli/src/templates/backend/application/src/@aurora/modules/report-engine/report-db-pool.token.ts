/**
 * DI token for the read-only `pg.Pool` connection pool used by the report engine.
 *
 * The pool is provided by `report-db-pool.provider.ts` and injected into
 * `ReportQueryBuilder` and `ReportPreflightService`.
 *
 * Credentials are read from environment variables (documented in
 * `cliter/reporting/CONTEXT.md`):
 *   REPORTS_DB_USER     — read-only PostgreSQL role name
 *   REPORTS_DB_PASSWORD — password for that role (managed via SOPS)
 *   REPORTS_DB_HOST     — database host (defaults to MAIN DB host if unset)
 *   REPORTS_DB_NAME     — database name (defaults to main DB name if unset)
 *   REPORTS_DB_PORT     — port (defaults to 5432)
 *
 * HR-PORTS-001 COMPLY: no imports from @app or @api.
 */
export const REPORT_DB_POOL = 'REPORT_DB_POOL' as const;
