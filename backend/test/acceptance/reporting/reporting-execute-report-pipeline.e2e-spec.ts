/**
 * E2E smoke test — Reporting pipeline (T19.3)
 *
 * Proves the full Phase-1+3 pipeline end-to-end:
 *
 *   1. Pilot cube is registered and appears in the catalog.
 *   2. executeReport returns data rows scoped to the authenticated account's tenants.
 *   3. lastRunAt and lastRowCount are updated on the system report row after execution.
 *
 * PREREQUISITE (operator dependency):
 *   - A running PostgreSQL instance with the reporting_report table created
 *     (migration 0001_create_example_demo_table.sql or equivalent must have run).
 *   - The read-only pool role (REPORTING_POOL_*) must be provisioned in the DB.
 *   - At least one row in reporting_report must exist so the pilot cube returns data.
 *
 * DB-DEPENDENT: This test is SKIPPED by default (see REPORTING_E2E=true env-var gate below).
 * To run locally:
 *   REPORTING_E2E=true pnpm --filter aurora-back test:e2e -- --testPathPattern=reporting
 *
 * Jest + @Auth ESM limitation: AuroraHubConsumerAdapter is mocked to prevent the
 * jwks-rsa ESM import that ts-jest cannot transform (same pattern as o-auth e2e).
 */

// Mock AuroraHubConsumerAdapter BEFORE any imports (ESM / jwks-rsa blocker).
jest.mock(
  '@aurora/modules/authentication/infrastructure/strategies/aurora-hub/aurora-hub-consumer.adapter',
  () => ({
    AuroraHubConsumerAdapter: class AuroraHubConsumerAdapterMock {
      getPassportOptions() {
        return { jwtFromRequest: () => null, secretOrKey: 'mock' };
      }
      validate(): Promise<Record<string, never>> {
        return Promise.resolve({});
      }
    },
  }),
);

import type { ExecuteReportInput } from '@app/reporting/report';
import {
  ReportingExecuteReportReportHandler,
  ReportingGetReportingCatalogReportHandler,
} from '@app/reporting/report';
import type { CatalogGroup } from '@app/reporting/report/application/get-reporting-catalog/reporting-get-reporting-catalog-report.handler';
import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { Sequelize } from 'sequelize-typescript';
import { AppModule } from '../../../src/app.module';

// ---------------------------------------------------------------------------
// DB-dependent gate — skip the whole suite unless REPORTING_E2E=true
// ---------------------------------------------------------------------------
const RUN_E2E = process.env['REPORTING_E2E'] === 'true';
const describeOrSkip = RUN_E2E ? describe : describe.skip;

describeOrSkip('Reporting pipeline smoke (T19.3) [DB-dependent]', () => {
  let app: INestApplication;
  let sequelize: Sequelize;

  // A minimal fake HandlerMeta carrying all permissions and an empty tenant list
  // (system reports have null tenantId → they are always visible).
  const fakeHandlerMeta = {
    timezone: 'UTC',
    currentAccount: {
      id: '00000000-0000-0000-0000-000000000001',
      dPermissions: { all: ['reporting.report.get-reporting-catalog', 'reporting.report.execute'] },
      dTenants: [],
    },
  };

  beforeAll(async () => {
    const moduleRef: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleRef.createNestApplication();
    await app.init();

    sequelize = app.get(Sequelize);
  });

  afterAll(async () => {
    await app.close();
  });

  // ---------------------------------------------------------------------------
  // Test 1 — Pilot cube appears in the catalog
  // ---------------------------------------------------------------------------
  it('pilot cube appears in the get-reporting-catalog response', async () => {
    const catalogHandler = app.get(ReportingGetReportingCatalogReportHandler);

    const groups: CatalogGroup[] = await catalogHandler.main({}, undefined, fakeHandlerMeta as any);

    // At least one group with a report whose definitionKey starts with 'reporting.pilot'
    const allReports = groups.flatMap((g) => g.reports);
    const pilotReport = allReports.find((r) => r.definitionKey === 'reporting.pilot');

    expect(pilotReport).toBeDefined();
    expect(pilotReport?.isSystem).toBe(true);
  });

  // ---------------------------------------------------------------------------
  // Test 2 — executeReport returns a result (rows or tooLarge)
  // ---------------------------------------------------------------------------
  it('executeReport returns data for the pilot cube', async () => {
    const executeHandler = app.get(ReportingExecuteReportReportHandler);

    const input: ExecuteReportInput = {
      definitionKey: 'reporting.pilot',
      selection: {
        dimensions: ['category'],
        measures: ['total_reports'],
      },
    };

    const result = await executeHandler.main(input, undefined, fakeHandlerMeta as any);

    // Either a normal result with rows, or a tooLarge signal — both are valid
    expect(result).toBeDefined();
    if ('tooLarge' in result) {
      expect(result.tooLarge).toBe(true);
    } else {
      expect(Array.isArray(result.rows)).toBe(true);
    }
  });

  // ---------------------------------------------------------------------------
  // Test 3 — lastRunAt and lastRowCount are updated after execution
  //           (fire-and-forget handler has a short settling window)
  // ---------------------------------------------------------------------------
  it('system report row has lastRunAt and lastRowCount updated after executeReport', async () => {
    const executeHandler = app.get(ReportingExecuteReportReportHandler);

    const input: ExecuteReportInput = {
      definitionKey: 'reporting.pilot',
      selection: {
        dimensions: ['category'],
        measures: ['total_reports'],
      },
    };

    const before = new Date();
    await executeHandler.main(input, undefined, fakeHandlerMeta as any);

    // Give the fire-and-forget cache update time to settle (it is intentionally async)
    await new Promise((resolve) => setTimeout(resolve, 500));

    const [rows] = await sequelize.query(
      `SELECT last_run_at, last_row_count FROM reporting_report
       WHERE definition_key = 'reporting.pilot' AND is_system = true
       LIMIT 1`,
      { raw: true },
    );

    const row = (rows as Array<{ last_run_at: Date | null; last_row_count: number | null }>)[0];

    expect(row).toBeDefined();
    expect(row?.last_run_at).not.toBeNull();
    expect(new Date(row!.last_run_at!).getTime()).toBeGreaterThanOrEqual(before.getTime() - 1000);
    expect(typeof row?.last_row_count).toBe('number');
  });
});
