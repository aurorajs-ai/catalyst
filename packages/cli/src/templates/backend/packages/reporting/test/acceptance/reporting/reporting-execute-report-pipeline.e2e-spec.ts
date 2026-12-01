/**
 * E2E smoke test — Reporting pipeline (T19.3)
 *
 * Proves the full Phase-1+3 pipeline end-to-end using the IAM cube
 * (`reporting.iam.accounts-by-role`):
 *
 *   1. The cube is registered and its seeded system report appears in the catalog.
 *   2. executeReport returns data rows scoped to the authenticated account's tenants.
 *   3. The shared (system) report row's lastRunAt/lastRowCount cache is NOT touched by
 *      execution — it is a shared row (tenantId null), so updating it would leak one
 *      tenant's usage into the catalog every other tenant sees.
 *
 * PREREQUISITE (operator dependency):
 *   - A running PostgreSQL instance with the reporting_report + iam_account /
 *     iam_role / iam_role_account tables created and migrated.
 *   - The read-only pool role (REPORTING_POOL_*) must be provisioned in the DB.
 *   - The system report row for the cube must be seeded (auto-seeded on boot).
 *
 * DB-DEPENDENT: This test is SKIPPED by default (see REPORTING_E2E=true env-var gate below).
 * To run locally:
 *   REPORTING_E2E=true pnpm --filter aurora-back test:e2e reporting-execute-report-pipeline
 */

import type { ExecuteReportInput } from '@app/reporting/report/index.js';
import {
  ReportingExecuteReportReportHandler,
  ReportingGetReportingCatalogReportHandler,
} from '@app/reporting/report/index.js';
import { DRIZZLE_CONNECTION } from '@aurorajs.dev/core-back';
import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { sql } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { AppModule } from '../../../src/app.module.js';

type Row = Record<string, unknown>;

// ---------------------------------------------------------------------------
// DB-dependent gate — skip the whole suite unless REPORTING_E2E=true
// ---------------------------------------------------------------------------
const RUN_E2E = process.env['REPORTING_E2E'] === 'true';
const describeOrSkip = RUN_E2E ? describe : describe.skip;

describeOrSkip('Reporting pipeline smoke (T19.3) [DB-dependent]', () => {
  let app: INestApplication;
  let db: NodePgDatabase;

  // A minimal fake HandlerMeta. `dPermissions.all` MUST carry both the catalog
  // permission (`reporting.catalog.access`) and the IAM cube's own `requiredPermissions`
  // (`iam.account.get`, `iam.role.get` — see accounts-by-role.cube.ts) or the catalog's
  // cube-level permission filter drops the report before any other assertion runs.
  // `dTenants` MUST be non-empty — ReportTenantScoper rejects an empty array with a 403
  // before building any query. The system report itself has tenantId null, so it stays
  // visible regardless of which tenant id this array holds (reportingIsReportVisible).
  const fakeHandlerMeta = {
    timezone: 'UTC',
    currentAccount: {
      id: '00000000-0000-0000-0000-000000000001',
      dPermissions: { all: ['reporting.catalog.access', 'iam.account.get', 'iam.role.get'] },
      dTenants: ['00000000-0000-0000-0000-000000000001'],
    },
  };

  beforeAll(async () => {
    const moduleRef: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleRef.createNestApplication();
    await app.init();

    db = moduleRef.get(DRIZZLE_CONNECTION, { strict: false });
  });

  afterAll(async () => {
    await app.close();
  });

  // ---------------------------------------------------------------------------
  // Test 1 — IAM cube appears in the catalog
  // ---------------------------------------------------------------------------
  it('IAM cube appears in the get-reporting-catalog response', async () => {
    const catalogHandler = app.get(ReportingGetReportingCatalogReportHandler);

    // The catalog handler returns a FLAT ReportingReport[] (grouping is client-side).
    const reports = await catalogHandler.main({}, undefined, fakeHandlerMeta as any);

    const iamReport = reports.find((r) => r.definitionKey === 'reporting.iam.accounts-by-role');

    expect(iamReport).toBeDefined();
    expect(iamReport?.isSystem).toBe(true);
  });

  // ---------------------------------------------------------------------------
  // Test 2 — executeReport returns a result (rows or tooLarge)
  // ---------------------------------------------------------------------------
  it('executeReport returns data for the IAM cube', async () => {
    const catalogHandler = app.get(ReportingGetReportingCatalogReportHandler);
    const executeHandler = app.get(ReportingExecuteReportReportHandler);

    // Execution is BY REPORT INSTANCE (design D2) — resolve the seeded system
    // report's id from the catalog first; there is no client-supplied
    // definitionKey/selection anymore.
    const reports = await catalogHandler.main({}, undefined, fakeHandlerMeta as any);
    const iamReport = reports.find((r) => r.definitionKey === 'reporting.iam.accounts-by-role');
    expect(iamReport).toBeDefined();

    const input: ExecuteReportInput = { reportId: iamReport!.id };

    const result = await executeHandler.main(input, fakeHandlerMeta as any);

    // Either a normal result with rows, or a tooLarge signal — both are valid
    expect(result).toBeDefined();
    if ('tooLarge' in result) {
      expect(result.tooLarge).toBe(true);
    } else {
      expect(Array.isArray(result.rows)).toBe(true);
    }
  });

  // ---------------------------------------------------------------------------
  // Test 3 — the SHARED (system) report row's cache is NOT touched by execution
  //           (handler.ts skips the cache dispatch for tenantId == null rows —
  //           writing it would leak one tenant's usage to every other tenant
  //           sharing the same system report in the catalog).
  //           A short settling window still applies: it proves absence of the
  //           write, not just its timing (fire-and-forget handler is async).
  // ---------------------------------------------------------------------------
  const fetchCacheRow = async (database: NodePgDatabase) => {
    const { rows } = await database.execute<Row>(sql`
      SELECT last_run_at, last_row_count FROM reporting_report
      WHERE definition_key = 'reporting.iam.accounts-by-role' AND is_system = true
      LIMIT 1
    `);
    const row = rows[0] as
      { last_run_at: string | Date | null; last_row_count: number | null } | undefined;
    // node-postgres returns timestamp columns as Date objects on some drivers and
    // ISO strings on others depending on parser config — normalize to epoch millis.
    return row
      ? {
          lastRunAt: row.last_run_at ? new Date(row.last_run_at).getTime() : null,
          lastRowCount: row.last_row_count,
        }
      : undefined;
  };

  it('shared system report row is NOT updated by executeReport (design D2 step 5)', async () => {
    const catalogHandler = app.get(ReportingGetReportingCatalogReportHandler);
    const executeHandler = app.get(ReportingExecuteReportReportHandler);

    const reports = await catalogHandler.main({}, undefined, fakeHandlerMeta as any);
    const iamReport = reports.find((r) => r.definitionKey === 'reporting.iam.accounts-by-role');
    expect(iamReport).toBeDefined();

    const input: ExecuteReportInput = { reportId: iamReport!.id };

    const before = await fetchCacheRow(db);
    expect(before).toBeDefined();

    await executeHandler.main(input, fakeHandlerMeta as any);

    // Give the fire-and-forget cache update time to settle (it is intentionally async) —
    // if the shared row were (incorrectly) updated, this window is enough to observe it.
    await new Promise((resolve) => setTimeout(resolve, 500));

    const after = await fetchCacheRow(db);

    expect(after).toBeDefined();
    expect(after?.lastRunAt).toBe(before?.lastRunAt);
    expect(after?.lastRowCount).toBe(before?.lastRowCount);
  });
});
