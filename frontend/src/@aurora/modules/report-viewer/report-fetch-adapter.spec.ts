import type { Observable } from 'rxjs';
import { of, Subject } from 'rxjs';
import { ReportFetchAdapter, type ExecuteReportParams } from './report-fetch-adapter';
import type { ReportColumnMeta, ReportDefinition, ReportResultFE } from './report-viewer.types';

// Minimal mock report definition
const mockColumns: ReportColumnMeta[] = [
  { key: 'region', role: 'dimension', label: 'Region' },
  { key: 'amount', role: 'measure', label: 'Amount' },
];

const mockClientReport: ReportDefinition = {
  id: '1',
  definitionKey: 'test.client',
  name: 'Test Report',
  description: 'A test report',
  category: { id: 'cat-1', name: 'Ventas', color: '#f97316' },
  resultMode: 'client',
  columns: mockColumns,
};

const mockServerReport: ReportDefinition = {
  id: '2',
  definitionKey: 'test.server',
  name: 'Server Report',
  description: 'A server report',
  category: { id: 'cat-2', name: 'Finanzas', color: '#16a34a' },
  resultMode: 'server',
  columns: mockColumns,
};

const mockResult: ReportResultFE = {
  columns: mockColumns,
  rows: [
    ['North', 100],
    ['South', 200],
  ],
  meta: { total: 2, mode: 'server' },
};

/** Simple spy that tracks calls with typed args. */
function makeExecuteSpy(obs: Observable<ReportResultFE> = of(mockResult)) {
  const calls: ExecuteReportParams[] = [];
  const fn = (params: ExecuteReportParams): Observable<ReportResultFE> => {
    calls.push(params);
    return obs;
  };
  return { fn, calls };
}

describe('ReportFetchAdapter', () => {
  let adapter: ReportFetchAdapter;

  beforeEach(() => {
    adapter = new ReportFetchAdapter();
  });

  // ── fetch() ────────────────────────────────────────────────────────────────

  describe('fetch()', () => {
    it('calls executeFn and returns the result', async () => {
      const { fn, calls } = makeExecuteSpy();
      adapter.setExecuteFn(fn);
      adapter.setReport(mockClientReport);

      const result = await adapter.fetch({});

      expect(calls.length).toBe(1);
      expect(result).toEqual(mockResult);
    });

    it('passes explicit pagination params to executeFn', async () => {
      const { fn, calls } = makeExecuteSpy();
      adapter.setExecuteFn(fn);
      adapter.setReport(mockServerReport);

      await adapter.fetch({ pagination: { page: 3, pageSize: 10 } });

      expect(calls[0].pagination).toEqual({ page: 3, pageSize: 10 });
    });

    it('passes explicit sort params to executeFn', async () => {
      const { fn, calls } = makeExecuteSpy();
      adapter.setExecuteFn(fn);
      adapter.setReport(mockServerReport);

      await adapter.fetch({ sort: [{ id: 'amount', desc: true }] });

      expect(calls[0].sort).toEqual([{ id: 'amount', desc: true }]);
    });

    it('passes explicit filters to executeFn', async () => {
      const { fn, calls } = makeExecuteSpy();
      adapter.setExecuteFn(fn);
      adapter.setReport(mockServerReport);

      const filters = [{ id: 'region', operator: 'eq' as const, value: { text: 'North' } }];
      await adapter.fetch({ filters });

      expect(calls[0].filters).toEqual(filters);
    });

    it('defaults filters to [] and sort to [] when not provided', async () => {
      const { fn, calls } = makeExecuteSpy();
      adapter.setExecuteFn(fn);
      adapter.setReport(mockServerReport);

      await adapter.fetch({});

      expect(calls[0].filters).toEqual([]);
      expect(calls[0].sort).toEqual([]);
    });

    it('returns null when no executeFn is set', async () => {
      adapter.setReport(mockClientReport);
      const result = await adapter.fetch({});
      expect(result).toBeNull();
    });

    it('returns null when no report is set', async () => {
      const { fn } = makeExecuteSpy();
      adapter.setExecuteFn(fn);
      const result = await adapter.fetch({});
      expect(result).toBeNull();
    });
  });

  // ── Loading state ──────────────────────────────────────────────────────────

  describe('loading state', () => {
    it('is true during fetch, then false after completion', async () => {
      const subject = new Subject<ReportResultFE>();
      const { fn } = makeExecuteSpy(subject.asObservable());
      adapter.setExecuteFn(fn);
      adapter.setReport(mockServerReport);

      const fetchPromise = adapter.fetch({});
      expect(adapter.loading).toBe(true);

      subject.next(mockResult);
      subject.complete();
      await fetchPromise;

      expect(adapter.loading).toBe(false);
    });
  });

  // ── Result ────────────────────────────────────────────────────────────────

  describe('result', () => {
    it('exposes the fetched result after completion', async () => {
      const { fn } = makeExecuteSpy();
      adapter.setExecuteFn(fn);
      adapter.setReport(mockServerReport);

      await adapter.fetch({});
      expect(adapter.result).toEqual(mockResult);
    });
  });
});
