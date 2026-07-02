import {
  Inject,
  Injectable,
  InternalServerErrorException,
  Logger,
  OnModuleInit,
} from '@nestjs/common';
import type { Sequelize } from 'sequelize';
import { QueryTypes } from 'sequelize';

import { REPORT_DB_POOL } from './report-db-pool.token';

/**
 * Boot-time preflight for the read-only report database pool.
 *
 * Runs once at `OnModuleInit`. Performs two checks:
 *  1. Connectivity: executes `SELECT current_user` to confirm the pool can connect.
 *  2. Effective write-denial: uses `has_table_privilege(current_user, oid, 'INSERT'|…)`
 *     aggregated over every user table in non-system schemas to confirm the connected
 *     role has NO effective INSERT, UPDATE, or DELETE capability on any persistent table.
 *
 * Why `has_table_privilege` instead of `information_schema.role_table_grants`?
 *   `role_table_grants` records the LITERAL grantee of each privilege. When a DBA does
 *   `GRANT writer_role TO reports_ro`, the INSERT privilege lives under `grantee = 'writer_role'`
 *   — never under `'reports_ro'` — so filtering by `grantee = current_user` silently misses
 *   all inherited privileges. PostgreSQL roles inherit by default (INHERIT is the default),
 *   meaning `reports_ro` would have effective write capability while the query returns no rows.
 *   That is a false-negative in the dangerous direction.
 *
 *   `has_table_privilege(current_user, oid, privilege)` resolves the FULL privilege chain:
 *   direct grants + role membership inheritance + PUBLIC grants. It is the authoritative
 *   PostgreSQL function for answering "can this session actually perform this operation?".
 *
 * Fail-closed invariant: any unexpected error during either check fails boot.
 * Ambiguity = fail. The check passes ONLY on explicit "no effective write access" evidence.
 *
 * HR-PORTS-001 COMPLY: no imports from @app or @api.
 *
 * @rule BR-REPORT (read-only-pool-preflight — design D4)
 */
@Injectable()
export class ReportPreflightService implements OnModuleInit {
  private readonly logger = new Logger(ReportPreflightService.name);

  constructor(
    @Inject(REPORT_DB_POOL)
    private readonly sequelize: Sequelize,
  ) {}

  async onModuleInit(): Promise<void> {
    this.logger.log('Report read-only pool preflight starting…');

    // Step 1: connectivity
    try {
      await this.sequelize.query('SELECT current_user');
    } catch (err) {
      const cause = err instanceof Error ? err.message : String(err);
      throw new InternalServerErrorException(
        `[ReportPreflightService] Read-only report pool failed connectivity check. ` +
          `Root cause: ${cause}. ` +
          `Ensure REPORTS_DB_* env vars are set and the role exists in the database.`,
      );
    }

    // Dev guard: only ENFORCE read-only when a dedicated reporting role is configured.
    // Without REPORTS_DB_USER the pool falls back to the MAIN (write-capable) credentials
    // (see report-db-pool.provider) so the app can still boot in local development. In that
    // case we do NOT abort boot — but we WARN loudly, because the engine is NOT running
    // read-only. Production MUST set REPORTS_DB_USER (SOPS) so the fail-closed check below runs.
    //
    // Fail closed (D4): in production this dev fallback is REFUSED, not warned. Same
    // NODE_ENV gate as reportDbPoolProvider — if REPORTS_DB_USER is missing in production,
    // boot MUST fail here even if the pool provider itself somehow did not already throw.
    if (!process.env['REPORTS_DB_USER']) {
      if (process.env['NODE_ENV'] === 'production') {
        throw new InternalServerErrorException(
          `[ReportPreflightService] REPORTS_DB_USER is NOT set in production. The dev fallback ` +
            `to the main (write-capable) database credentials is REFUSED in production (design D4: ` +
            `fail closed if it can write). Provision a dedicated read-only role and set ` +
            `REPORTS_DB_USER / REPORTS_DB_PASSWORD via SOPS before booting.`,
        );
      }

      this.logger.warn(
        '[ReportPreflightService] REPORTS_DB_USER is NOT set — the report pool is using the main ' +
          '(write-capable) database credentials as a DEV FALLBACK. Read-only enforcement is SKIPPED. ' +
          'This is for local development ONLY. In production you MUST provision a dedicated read-only ' +
          'role and set REPORTS_DB_USER / REPORTS_DB_PASSWORD via SOPS — otherwise report execution ' +
          'runs without the read-only safety net.',
      );
      return;
    }

    // Step 2: effective privilege check (fail-closed) — enforced whenever a dedicated
    // reporting role is configured.
    //
    // has_table_privilege resolves the full privilege chain: direct grants +
    // role-membership inheritance + PUBLIC grants. This is the only correct way
    // to detect whether a role can effectively write, regardless of how that
    // capability was granted.
    await this.checkNoEffectiveWritePrivileges();

    this.logger.log('Report read-only pool preflight passed: role has no effective write access.');
  }

  // ---------------------------------------------------------------------------
  // Effective privilege check — no side effects, no write operations
  // ---------------------------------------------------------------------------

  private async checkNoEffectiveWritePrivileges(): Promise<void> {
    let hasWrite: boolean;

    try {
      // Aggregate over all persistent user tables (relkind 'r' = table, 'p' = partitioned table)
      // in non-system schemas. For each table, ask whether current_user can INSERT, UPDATE,
      // or DELETE via the effective privilege chain (direct + inherited + PUBLIC).
      //
      // bool_or returns NULL when there are no user tables — treated as false (no write access).
      const rows = (await this.sequelize.query(
        `SELECT bool_or(
           has_table_privilege(current_user, c.oid, 'INSERT') OR
           has_table_privilege(current_user, c.oid, 'UPDATE') OR
           has_table_privilege(current_user, c.oid, 'DELETE')
         ) AS has_write
         FROM pg_catalog.pg_class c
         JOIN pg_catalog.pg_namespace n ON n.oid = c.relnamespace
         WHERE c.relkind IN ('r', 'p')
           AND n.nspname NOT IN ('pg_catalog', 'information_schema')`,
        { type: QueryTypes.SELECT, raw: true },
      )) as Array<{ has_write: boolean | null }>;

      // bool_or returns NULL when no user tables exist — treat as no write access.
      hasWrite = rows[0]?.has_write === true;
    } catch (err) {
      const cause = err instanceof Error ? err.message : String(err);
      throw new InternalServerErrorException(
        `[ReportPreflightService] Read-only pool preflight FAILED: ` +
          `could not execute effective privilege introspection via has_table_privilege. ` +
          `Root cause: ${cause}. ` +
          `Verify the role can query pg_catalog.pg_class and pg_catalog.pg_namespace.`,
      );
    }

    if (hasWrite) {
      throw new InternalServerErrorException(
        `[ReportPreflightService] Read-only pool preflight FAILED: ` +
          `the database role "${process.env['REPORTS_DB_USER'] ?? 'unknown'}" has effective ` +
          `INSERT, UPDATE, or DELETE access on at least one user table (including via inherited roles). ` +
          `The report pool MUST connect with a role that has no effective write access on any table. ` +
          `Revoke INSERT/UPDATE/DELETE from the role and all roles it inherits, then restart.`,
      );
    }
  }
}
