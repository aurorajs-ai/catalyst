// T-457 — per-account isolation of the reporting API surface.
//
// Threat: the generic CRUD endpoints generated from the YAML do not filter by account or tenant.
// Any end user who could open the catalog (it reused `reporting.report.get`) could paginate other
// accounts' private reports, and the generated `report-favorite` pivot endpoints let the client
// choose the `accountId`. The fix keeps the generic report CRUD as an admin surface, gives the
// end-user operations their own permission, and removes every generic pivot transport.

import { ReportingReportFieldSchema } from '@app/reporting/report/domain/index.js';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { ReportingExecuteReportReportController } from './report/controllers/reporting-execute-report-report.controller.js';
import { ReportingGetReportingCatalogReportController } from './report/controllers/reporting-get-reporting-catalog-report.controller.js';
import { ReportingToggleReportFavoriteReportController } from './report/controllers/reporting-toggle-report-favorite-report.controller.js';
import { ReportingExecuteReportReportResolver } from './report/resolvers/reporting-execute-report-report.resolver.js';
import { ReportingGetReportingCatalogReportResolver } from './report/resolvers/reporting-get-reporting-catalog-report.resolver.js';
import { ReportingToggleReportFavoriteReportResolver } from './report/resolvers/reporting-toggle-report-favorite-report.resolver.js';
import { ReportingModule } from './reporting.module.js';

const END_USER_PERMISSION = 'reporting.catalog.access';

const permissionsOf = (target: object): string[] => Reflect.getMetadata('permissions', target);

describe('reporting end-user operations are gated by their own permission', () => {
  const cases: [string, object][] = [
    ['get-reporting-catalog controller', ReportingGetReportingCatalogReportController],
    ['execute-report controller', ReportingExecuteReportReportController],
    ['toggle-report-favorite controller', ReportingToggleReportFavoriteReportController],
    ['get-reporting-catalog resolver', ReportingGetReportingCatalogReportResolver],
    ['execute-report resolver', ReportingExecuteReportReportResolver],
    ['toggle-report-favorite resolver', ReportingToggleReportFavoriteReportResolver],
  ];

  it.each(cases)('%s requires only the end-user permission', (_name, target) => {
    expect(permissionsOf(target)).toEqual([END_USER_PERMISSION]);
  });
});

describe('ReportingModule registers no generic report-favorite transport', () => {
  // Names the generator gives the pivot's CRUD transports (create, find, get, paginate, update,
  // delete). It deliberately skips the hand-written toggle-report-favorite endpoint.
  const GENERIC_PIVOT =
    /^Reporting(Create|Find|Get|Paginate|Update|Delete)\w*(ReportFavorite|ReportsFavorites)/;

  const names = (key: 'controllers' | 'providers'): string[] =>
    (Reflect.getMetadata(key, ReportingModule) as unknown[])
      .map((entry) => (typeof entry === 'function' ? entry.name : ''))
      .filter(Boolean);

  it('has no report-favorite controller', () => {
    expect(names('controllers').filter((n) => GENERIC_PIVOT.test(n))).toEqual([]);
  });

  it('has no report-favorite resolver', () => {
    expect(names('providers').filter((n) => /Resolver$/.test(n) && GENERIC_PIVOT.test(n))).toEqual(
      [],
    );
  });
});

describe('report.accountId never comes from the client', () => {
  it('is declared readOnly in the field schema', () => {
    const accountId = ReportingReportFieldSchema.find((field) => field.name === 'accountId');
    expect((accountId as { readOnly?: boolean } | undefined)?.readOnly).toBe(true);
  });

  it('is absent from the create and update GraphQL inputs', () => {
    const sdl = readFileSync(
      fileURLToPath(new URL('./report/graphql/reporting-report.graphql', import.meta.url)),
      'utf8',
    );
    for (const input of [
      'ReportingCreateReportInput',
      'ReportingUpdateReportByIdInput',
      'ReportingUpdateReportsInput',
    ]) {
      const body = new RegExp(`input ${input} \\{([^}]*)\\}`).exec(sdl)?.[1] ?? '';
      expect(body, input).not.toBe('');
      expect(body, input).not.toMatch(/\baccountId\b/);
    }
  });
});
