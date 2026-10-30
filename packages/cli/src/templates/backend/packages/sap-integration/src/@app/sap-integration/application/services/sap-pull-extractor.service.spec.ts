import {
  SapIntegrationSapPullRecordStatusEnum,
  SapIntegrationSapSyncErrorStageEnum,
} from '@api/graphql.js';
import { sapIntegrationSapPullRecordTable } from '@app/sap-integration/sap-pull-record/index.js';
import { SapIntegrationUpdateSapPullSourceByIdService } from '@app/sap-integration/sap-pull-source/index.js';
import { Logger } from '@nestjs/common';
import { PgDialect } from 'drizzle-orm/pg-core';
import { readFileSync } from 'node:fs';
import { SapPullStageError } from './sap-pull-delta.js';
import { SapPullExtractorService } from './sap-pull-extractor.service.js';

// 2026-10-08 00:00:00 UTC
const OCT_8 = 1791417600000;
// 2026-10-09 00:00:00 UTC
const OCT_9 = OCT_8 + 86_400_000;

const buildSource = (overrides: Record<string, unknown> = {}) => ({
  id: 'src-1',
  businessObjectCode: 'Widget',
  service: 'API_WIDGET',
  entitySet: 'A_Widget',
  keyField: 'Key',
  expand: null,
  select: null,
  creationDateField: 'CreatedOn',
  creationTimeField: 'CreatedAt',
  changeDateField: 'ChangedOn',
  changeTimeField: 'ChangedAt',
  pageSize: 2,
  intervalMinutes: 15,
  overlapSeconds: 600,
  maxAttempts: 5,
  retentionDays: 30,
  isActive: true,
  watermarkDate: null,
  watermarkTime: null,
  creationWatermarkDate: null,
  creationWatermarkTime: null,
  ...overrides,
});

const changed = (key: string, ms: number, time: string) => ({
  Key: key,
  ChangedOn: `/Date(${ms})/`,
  ChangedAt: time,
  CreatedOn: `/Date(${OCT_8 - 86_400_000})/`,
  CreatedAt: 'PT01H00M00S',
});

const neverChanged = (key: string, ms: number, time: string) => ({
  Key: key,
  ChangedOn: null,
  ChangedAt: null,
  CreatedOn: `/Date(${ms})/`,
  CreatedAt: time,
});

interface Harness {
  extractor: SapPullExtractorService;
  events: string[];
  sap: { fetchCollection: ReturnType<typeof vi.fn> };
  findSource: { main: ReturnType<typeof vi.fn> };
  updateSource: { main: ReturnType<typeof vi.fn> };
  createRecords: { main: ReturnType<typeof vi.fn> };
  db: { delete: ReturnType<typeof vi.fn> };
  purgeWhere: ReturnType<typeof vi.fn>;
  purgeReturning: ReturnType<typeof vi.fn>;
  syncState: { updateSyncState: ReturnType<typeof vi.fn> };
  config: { get: ReturnType<typeof vi.fn> };
}

/** `pages` are served in call order, whichever pass asks; an Error is thrown instead. */
const build = (source: unknown, pages: Array<unknown[] | Error> = []): Harness => {
  const events: string[] = [];
  const queue = [...pages];

  const sap = {
    fetchCollection: vi.fn(async () => {
      events.push('fetch');
      const next = queue.shift();
      if (next instanceof Error) throw next;
      return next ?? [];
    }),
  };
  const findSource = { main: vi.fn().mockResolvedValue(source) };
  const updateSource = {
    main: vi.fn(async () => {
      events.push('watermark');
    }),
  };
  const createRecords = {
    main: vi.fn(async () => {
      events.push('store');
    }),
  };
  // `where` resolves like a plain `DELETE`; `returning` must stay unused (it would load every row).
  const purgeReturning = vi.fn();
  const purgeWhere = vi.fn(async () => {
    events.push('purge');
  });
  const db = {
    delete: vi.fn(() => ({ where: purgeWhere, returning: purgeReturning })),
  };
  const syncState = {
    updateSyncState: vi.fn(async () => {
      events.push('syncState');
    }),
  };
  const config = { get: vi.fn().mockReturnValue('CONN-1') };

  const extractor = new SapPullExtractorService(
    sap as never,
    findSource as never,
    updateSource as never,
    createRecords as never,
    db as never,
    syncState as never,
    config as never,
  );

  return {
    extractor,
    events,
    sap,
    findSource,
    updateSource,
    createRecords,
    db,
    purgeWhere,
    purgeReturning,
    syncState,
    config,
  };
};

const filterOf = (h: Harness, call: number): string =>
  h.sap.fetchCollection.mock.calls[call][0].filter;
const specOf = (h: Harness, call: number) => h.sap.fetchCollection.mock.calls[call][0];

describe('SapPullExtractorService — read side', () => {
  it('(a) a short page ends the pass and pass B starts only after pass A ended', async () => {
    const h = build(buildSource(), [
      [changed('K1', OCT_8, 'PT10H00M00S'), changed('K2', OCT_8, 'PT11H00M00S')],
      [changed('K3', OCT_8, 'PT12H00M00S')],
      [],
    ]);

    await h.extractor.extract('src-1');

    expect(h.sap.fetchCollection).toHaveBeenCalledTimes(3);
    expect(filterOf(h, 0)).toMatch(/^ChangedOn ne null/);
    expect(filterOf(h, 1)).toMatch(/^ChangedOn ne null/);
    expect(filterOf(h, 2)).toMatch(/^ChangedOn eq null/);
  });

  it('(b) a full page is followed by a request, and an empty one ends the pass', async () => {
    const h = build(buildSource(), [
      [changed('K1', OCT_8, 'PT10H00M00S'), changed('K2', OCT_8, 'PT11H00M00S')],
      [],
      [],
    ]);

    await h.extractor.extract('src-1');

    expect(h.sap.fetchCollection).toHaveBeenCalledTimes(3);
  });

  it('(c) the next page continues strictly after the last record read and carries no $skip', async () => {
    const h = build(buildSource(), [
      [changed('K1', OCT_8, 'PT10H00M00S'), changed('K2', OCT_8, 'PT11H30M15S')],
      [],
      [],
    ]);

    await h.extractor.extract('src-1');

    const d = "datetime'2026-10-08T00:00:00'";
    const t = "time'PT11H30M15S'";
    expect(filterOf(h, 1)).toBe(
      `ChangedOn ne null and (ChangedOn gt ${d} or (ChangedOn eq ${d} and ` +
        `(ChangedAt gt ${t} or (ChangedAt eq ${t} and Key gt 'K2'))))`,
    );
    expect(specOf(h, 1).skip).toBeUndefined();
    expect(specOf(h, 0).skip).toBeUndefined();
  });

  it('(d) pass B pages by creation date, time and key', async () => {
    const h = build(buildSource(), [
      [],
      [neverChanged('N1', OCT_8, 'PT01H00M00S'), neverChanged('N2', OCT_9, 'PT02H00M00S')],
      [],
    ]);

    await h.extractor.extract('src-1');

    expect(specOf(h, 0).orderBy).toEqual(['ChangedOn', 'ChangedAt', 'Key']);
    expect(specOf(h, 1).orderBy).toEqual(['CreatedOn', 'CreatedAt', 'Key']);
    expect(filterOf(h, 2)).toBe(
      "ChangedOn eq null and (CreatedOn gt datetime'2026-10-09T00:00:00' or " +
        "(CreatedOn eq datetime'2026-10-09T00:00:00' and (CreatedAt gt time'PT02H00M00S' or " +
        "(CreatedAt eq time'PT02H00M00S' and Key gt 'N2'))))",
    );
  });

  it('(e) requests the service, entity set, page size and expand of the source row', async () => {
    const h = build(buildSource({ pageSize: 7, expand: 'to_A, to_B' }));

    await h.extractor.extract('src-1');

    expect(specOf(h, 0)).toMatchObject({
      service: 'API_WIDGET',
      entitySet: 'A_Widget',
      top: 7,
      expand: ['to_A', 'to_B'],
      odataVersion: 'v2',
    });
  });

  it('(f) widens $select with the key and the four date and time fields', async () => {
    const h = build(buildSource({ select: 'Name,Key' }));

    await h.extractor.extract('src-1');

    expect(specOf(h, 0).select).toEqual([
      'Name',
      'Key',
      'CreatedOn',
      'CreatedAt',
      'ChangedOn',
      'ChangedAt',
    ]);
  });

  it('(g) sends no $select and no $expand when the source declares none', async () => {
    const h = build(buildSource());

    await h.extractor.extract('src-1');

    expect(specOf(h, 0).select).toBeUndefined();
    expect(specOf(h, 0).expand).toBeUndefined();
  });

  it('(h) without a watermark the first page of each pass is a full load', async () => {
    const h = build(buildSource());

    await h.extractor.extract('src-1');

    expect(filterOf(h, 0)).toBe('ChangedOn ne null');
    expect(filterOf(h, 1)).toBe('ChangedOn eq null');
  });

  it('(i) with both watermarks each pass starts at ITS OWN watermark minus overlap', async () => {
    const h = build(
      buildSource({
        watermarkDate: '2026-10-08',
        watermarkTime: '00:05:00',
        creationWatermarkDate: '2026-10-06',
        creationWatermarkTime: '12:10:00',
      }),
    );

    await h.extractor.extract('src-1');

    const DA = "datetime'2026-10-07T00:00:00'";
    const TA = "time'PT23H55M00S'";
    const DB = "datetime'2026-10-06T00:00:00'";
    const TB = "time'PT12H00M00S'";
    expect(filterOf(h, 0)).toBe(
      `ChangedOn ne null and (ChangedOn gt ${DA} or (ChangedOn eq ${DA} and ChangedAt gt ${TA}))`,
    );
    expect(filterOf(h, 1)).toBe(
      `ChangedOn eq null and (CreatedOn gt ${DB} or (CreatedOn eq ${DB} and CreatedAt gt ${TB}))`,
    );
  });

  it('(i2) a pass without its own watermark is a full load while the other pass starts at its cutoff', async () => {
    const h = build(buildSource({ watermarkDate: '2026-10-08', watermarkTime: '00:05:00' }));

    await h.extractor.extract('src-1');

    expect(filterOf(h, 0)).toMatch(/^ChangedOn ne null and \(ChangedOn gt/);
    expect(filterOf(h, 1)).toBe('ChangedOn eq null');
  });

  it('(j) the overlap applies to the first page only', async () => {
    const h = build(buildSource({ watermarkDate: '2026-10-08', watermarkTime: '00:05:00' }), [
      [changed('K1', OCT_8, 'PT10H00M00S'), changed('K2', OCT_8, 'PT11H00M00S')],
      [],
      [],
    ]);

    await h.extractor.extract('src-1');

    expect(filterOf(h, 1)).not.toContain('2026-10-07');
    expect(filterOf(h, 1)).toContain("Key gt 'K2'");
  });
});

describe('SapPullExtractorService — write side', () => {
  it('(k) stores every page as PENDING rows before requesting the next one', async () => {
    const page1 = [changed('K1', OCT_8, 'PT10H00M00S'), changed('K2', OCT_8, 'PT11H00M00S')];
    const page2 = [changed('K3', OCT_8, 'PT12H00M00S')];
    const h = build(buildSource(), [page1, page2, []]);

    await h.extractor.extract('src-1');

    expect(h.events.slice(0, 5)).toEqual(['fetch', 'store', 'fetch', 'store', 'fetch']);
    const [firstBatch] = h.createRecords.main.mock.calls[0];
    expect(firstBatch).toHaveLength(2);
    expect(firstBatch[0]).toMatchObject({
      businessObjectCode: 'Widget',
      sapKey: 'K1',
      payload: page1[0],
      status: SapIntegrationSapPullRecordStatusEnum.PENDING,
      attempts: 0,
    });
    expect(h.createRecords.main.mock.calls[1][0]).toHaveLength(1);
    expect(new Set(firstBatch.map((row: { id: string }) => row.id)).size).toBe(2);
  });

  it('(l) stores a new row each time the same key is extracted and never updates an existing one', async () => {
    const record = changed('K1', OCT_8, 'PT10H00M00S');
    const h = build(buildSource(), [[record], [], [record], []]);

    await h.extractor.extract('src-1');
    await h.extractor.extract('src-1');

    const ids = h.createRecords.main.mock.calls.map(([rows]) => rows[0].id);
    expect(h.createRecords.main).toHaveBeenCalledTimes(2);
    expect(ids[0]).not.toBe(ids[1]);
  });

  it('(m) stores the raw payload of a record without mapping it', async () => {
    const record = { ...neverChanged('N1', OCT_8, 'PT01H00M00S'), Extra: { nested: [1, 2] } };
    const h = build(buildSource(), [[], [record], []]);

    await h.extractor.extract('src-1');

    expect(h.createRecords.main.mock.calls[0][0][0].payload).toBe(record);
  });

  it('(n) writes each pass its own watermark, together, after the last page', async () => {
    const h = build(buildSource(), [
      [changed('K1', OCT_8, 'PT10H00M00S')],
      [neverChanged('N1', OCT_8, 'PT11H15M30S')],
    ]);

    await h.extractor.extract('src-1');

    expect(h.updateSource.main).toHaveBeenCalledTimes(1);
    expect(h.updateSource.main).toHaveBeenCalledWith({
      id: 'src-1',
      watermarkDate: '2026-10-08',
      watermarkTime: '10:00:00',
      creationWatermarkDate: '2026-10-08',
      creationWatermarkTime: '11:15:30',
    });
    const lastStore = h.events.lastIndexOf('store');
    expect(h.events.indexOf('watermark')).toBeGreaterThan(lastStore);
    expect(h.events.filter((e) => e === 'fetch')).toHaveLength(2);
    expect(h.events.indexOf('watermark')).toBeGreaterThan(h.events.lastIndexOf('fetch'));
  });

  it('(n2) a pass that read nothing leaves its own watermark out of the write', async () => {
    const onlyA = build(buildSource(), [[changed('K1', OCT_8, 'PT10H00M00S')], []]);
    await onlyA.extractor.extract('src-1');
    expect(onlyA.updateSource.main).toHaveBeenCalledWith({
      id: 'src-1',
      watermarkDate: '2026-10-08',
      watermarkTime: '10:00:00',
    });

    const onlyB = build(buildSource(), [[], [neverChanged('N1', OCT_8, 'PT11H15M30S')]]);
    await onlyB.extractor.extract('src-1');
    expect(onlyB.updateSource.main).toHaveBeenCalledWith({
      id: 'src-1',
      creationWatermarkDate: '2026-10-08',
      creationWatermarkTime: '11:15:30',
    });
  });

  it('(n3) a long pass B does not drag the pass A watermark forward, so a change stamped meanwhile is read next cycle', async () => {
    // Pass A ends at 10:00 and pass B ends at 12:00. A record changed at 11:00, after pass A
    // ended, must still fall above the next cycle's pass A cutoff.
    const h = build(buildSource(), [
      [changed('K1', OCT_8, 'PT10H00M00S')],
      [neverChanged('N1', OCT_8, 'PT12H00M00S')],
    ]);

    await h.extractor.extract('src-1');

    const written = h.updateSource.main.mock.calls[0][0];
    expect(written.watermarkTime).toBe('10:00:00');
    expect(written.creationWatermarkTime).toBe('12:00:00');
  });

  it('(o) a failed read on page N leaves the watermark untouched and keeps the earlier rows', async () => {
    const h = build(buildSource(), [
      [changed('K1', OCT_8, 'PT10H00M00S'), changed('K2', OCT_8, 'PT11H00M00S')],
      new Error('socket hang up'),
    ]);

    const error = await h.extractor.extract('src-1').catch((e: unknown) => e);

    expect(error).toBeInstanceOf(SapPullStageError);
    expect((error as SapPullStageError).stage).toBe(SapIntegrationSapSyncErrorStageEnum.FETCH);
    expect((error as SapPullStageError).message).toContain('socket hang up');
    expect(h.createRecords.main).toHaveBeenCalledTimes(1);
    expect(h.updateSource.main).not.toHaveBeenCalled();
  });

  it('(p) an empty cycle leaves the watermark', async () => {
    const h = build(buildSource({ watermarkDate: '2026-10-08', watermarkTime: '10:00:00' }));

    await h.extractor.extract('src-1');

    expect(h.createRecords.main).not.toHaveBeenCalled();
    expect(h.updateSource.main).not.toHaveBeenCalled();
  });

  it('(q) a storage fault is tagged PROJECT and keeps the watermark', async () => {
    const h = build(buildSource(), [[changed('K1', OCT_8, 'PT10H00M00S')]]);
    h.createRecords.main.mockRejectedValue(new Error('connection terminated'));

    const error = await h.extractor.extract('src-1').catch((e: unknown) => e);

    expect((error as SapPullStageError).stage).toBe(SapIntegrationSapSyncErrorStageEnum.PROJECT);
    expect((error as SapPullStageError).message).toContain('connection terminated');
    expect(h.updateSource.main).not.toHaveBeenCalled();
  });

  it('(r) a failure writing the watermark is tagged PROJECT', async () => {
    const h = build(buildSource(), [[changed('K1', OCT_8, 'PT10H00M00S')]]);
    h.updateSource.main.mockRejectedValue(new Error('deadlock detected'));

    const error = await h.extractor.extract('src-1').catch((e: unknown) => e);

    expect((error as SapPullStageError).stage).toBe(SapIntegrationSapSyncErrorStageEnum.PROJECT);
    expect(h.syncState.updateSyncState).not.toHaveBeenCalled();
  });

  it('(s) a record with a date set and a null time fails as PROJECT before its page is stored', async () => {
    const broken = { ...changed('K2', OCT_8, 'PT11H00M00S'), ChangedAt: null };
    const h = build(buildSource(), [[changed('K1', OCT_8, 'PT10H00M00S'), broken]]);

    const error = await h.extractor.extract('src-1').catch((e: unknown) => e);

    expect((error as SapPullStageError).stage).toBe(SapIntegrationSapSyncErrorStageEnum.PROJECT);
    expect((error as SapPullStageError).message).toMatch(/ChangedAt/);
    expect((error as SapPullStageError).message).toMatch(/K2/);
    expect(h.createRecords.main).not.toHaveBeenCalled();
    expect(h.updateSource.main).not.toHaveBeenCalled();
  });
});

describe('SapPullExtractorService — page size', () => {
  it.each([0, -5, 1.5])(
    '(ad) pageSize %s fails the cycle as PROJECT before any request, instead of paging forever',
    async (pageSize) => {
      const h = build({ ...buildSource(), pageSize });

      const error = await h.extractor.extract('src-1').catch((e: unknown) => e);

      expect(error).toBeInstanceOf(SapPullStageError);
      expect((error as SapPullStageError).stage).toBe(SapIntegrationSapSyncErrorStageEnum.PROJECT);
      expect((error as SapPullStageError).message).toContain('pageSize');
      expect(h.sap.fetchCollection).not.toHaveBeenCalled();
    },
  );
});

describe('SapPullExtractorService — half-set watermark', () => {
  it.each([
    ['watermarkDate', { watermarkDate: '2026-10-08', watermarkTime: null }],
    ['watermarkTime', { watermarkDate: null, watermarkTime: '10:00:00' }],
    ['creationWatermarkTime', { creationWatermarkDate: '2026-10-08', creationWatermarkTime: null }],
    ['creationWatermarkDate', { creationWatermarkDate: null, creationWatermarkTime: '10:00:00' }],
  ])(
    '(ac) only %s set fails the cycle as PROJECT before any request or write',
    async (field, set) => {
      const h = build(buildSource(set));

      const error = await h.extractor.extract('src-1').catch((e: unknown) => e);

      expect(error).toBeInstanceOf(SapPullStageError);
      expect((error as SapPullStageError).stage).toBe(SapIntegrationSapSyncErrorStageEnum.PROJECT);
      expect((error as SapPullStageError).message).toContain('Widget');
      expect((error as SapPullStageError).message).toContain(field);
      expect(h.sap.fetchCollection).not.toHaveBeenCalled();
      expect(h.createRecords.main).not.toHaveBeenCalled();
      expect(h.updateSource.main).not.toHaveBeenCalled();
    },
  );
});

describe('SapPullExtractorService — end of the cycle', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('(t) records a successful cycle in the sync state with the connection label', async () => {
    const h = build(buildSource(), [[changed('K1', OCT_8, 'PT10H00M00S')]]);

    await h.extractor.extract('src-1');

    expect(h.config.get).toHaveBeenCalledWith('SAP_CONNECTION_ID');
    expect(h.syncState.updateSyncState).toHaveBeenCalledWith('CONN-1', 'Widget', true);
  });

  it('(u) uses a null connection label when none is configured', async () => {
    const h = build(buildSource());
    h.config.get.mockReturnValue(undefined);

    await h.extractor.extract('src-1');

    expect(h.syncState.updateSyncState).toHaveBeenCalledWith(null, 'Widget', true);
  });

  it('(v) purges only PROCESSED rows of the business object older than the retention', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-10-08T12:00:00.000Z'));
    const h = build(buildSource({ retentionDays: 30 }));

    await h.extractor.extract('src-1');

    expect(h.db.delete).toHaveBeenCalledTimes(1);
    expect(h.db.delete).toHaveBeenCalledWith(sapIntegrationSapPullRecordTable);
    expect(h.purgeWhere).toHaveBeenCalledTimes(1);
    const { sql, params } = new PgDialect().sqlToQuery(h.purgeWhere.mock.calls[0][0]);
    expect(sql).toBe(
      '(("sap_integration_sap_pull_record"."business_object_code" = $1) ' +
        'and ("sap_integration_sap_pull_record"."status" = $2) ' +
        'and ("sap_integration_sap_pull_record"."processed_at" < $3))',
    );
    expect(params).toEqual([
      'Widget',
      SapIntegrationSapPullRecordStatusEnum.PROCESSED,
      '2026-09-08T12:00:00.000Z',
    ]);
    // A RETURNING delete would materialise every payload it removes.
    expect(h.purgeReturning).not.toHaveBeenCalled();
  });

  it('(w) purges after the watermark and the sync state', async () => {
    const h = build(buildSource(), [[changed('K1', OCT_8, 'PT10H00M00S')]]);

    await h.extractor.extract('src-1');

    expect(h.events.slice(-3)).toEqual(['watermark', 'syncState', 'purge']);
  });

  it('(x) a failed cycle neither records success nor purges', async () => {
    const h = build(buildSource(), [new Error('boom')]);

    await h.extractor.extract('src-1').catch(() => undefined);

    expect(h.syncState.updateSyncState).not.toHaveBeenCalled();
    expect(h.db.delete).not.toHaveBeenCalled();
  });

  it('(y) a purge failure is tagged PROJECT', async () => {
    const h = build(buildSource());
    h.purgeWhere.mockRejectedValue(new Error('lock timeout'));

    const error = await h.extractor.extract('src-1').catch((e: unknown) => e);

    expect((error as SapPullStageError).stage).toBe(SapIntegrationSapSyncErrorStageEnum.PROJECT);
  });

  it.each([
    ['inactive', buildSource({ isActive: false })],
    ['missing', null],
  ])('(z) an %s source warns and returns without a request or a write', async (_, source) => {
    const warn = vi.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
    const h = build(source);

    await h.extractor.extract('src-1');

    expect(warn).toHaveBeenCalledTimes(1);
    expect(h.sap.fetchCollection).not.toHaveBeenCalled();
    expect(h.createRecords.main).not.toHaveBeenCalled();
    expect(h.updateSource.main).not.toHaveBeenCalled();
    expect(h.syncState.updateSyncState).not.toHaveBeenCalled();
    expect(h.db.delete).not.toHaveBeenCalled();
  });
});

describe('SapPullExtractorService — what the extractor must not know or touch', () => {
  it('(ad2) writes the watermark through the update service, never the handler', () => {
    const dependencies: unknown[] = Reflect.getMetadata(
      'design:paramtypes',
      SapPullExtractorService,
    );

    expect(dependencies).toContain(SapIntegrationUpdateSapPullSourceByIdService);
    expect(dependencies.map((dependency) => (dependency as { name: string }).name)).not.toContain(
      'SapIntegrationUpdateSapPullSourceByIdHandler',
    );
  });

  const source = readFileSync(new URL('./sap-pull-extractor.service.ts', import.meta.url), 'utf8');

  it('(aa) names no business entity or entity field', () => {
    expect(source).not.toMatch(/BusinessPartner|LastChange/);
  });

  it('(ab) does not reach the event log nor the event projection', () => {
    expect(source).not.toMatch(/event-log|EventLog|SapEventProjector|sap-event-projector/);
  });
});
