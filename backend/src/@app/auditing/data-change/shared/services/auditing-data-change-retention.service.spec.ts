import {
  DRIZZLE_CONNECTION,
  REQUEST_CONTEXT_ACTOR_KIND,
  RequestContext,
} from '@aurorajs.dev/core-back';
import { TOOLS_KEY_VALUE_CONFIG } from '@bridges/tools/key-value/ports/index.js';
import { Logger } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { StringChunk } from 'drizzle-orm';
import type { Mock } from 'vitest';
import {
  AUDITING_DATA_CHANGE_PURGE_BATCH_SIZE,
  AuditingDataChangeRetentionService,
} from './auditing-data-change-retention.service.js';

const DAY_MS = 24 * 60 * 60 * 1000;
const NOW = new Date('2026-12-15T04:00:00Z');
const BATCH = AUDITING_DATA_CHANGE_PURGE_BATCH_SIZE;

const isStringChunk = (chunk: unknown): chunk is StringChunk => chunk instanceof StringChunk;
const chunks = (query: unknown): unknown[] =>
  (query as { queryChunks?: unknown[] }).queryChunks ?? [];
const boundParams = (query: unknown): unknown[] => chunks(query).filter((c) => !isStringChunk(c));
const sqlText = (query: unknown): string =>
  chunks(query)
    .map((chunk) => (isStringChunk(chunk) ? String(chunk.value) : '?'))
    .join('');

describe('AuditingDataChangeRetentionService', () => {
  let service: AuditingDataChangeRetentionService;
  let tx: { execute: Mock };
  let db: { transaction: Mock };
  let getKeyValue: Mock;
  let warn: ReturnType<typeof vi.spyOn>;

  /** `batches`: rowCount of each successive DELETE; the lock answers `lockAnswers` in order. */
  const build = async (options: {
    retention: unknown;
    batches?: number[];
    lockAnswers?: boolean[];
  }) => {
    const batches = [...(options.batches ?? [])];
    const lockAnswers = [...(options.lockAnswers ?? [])];
    tx = {
      execute: vi.fn().mockImplementation(async (query: unknown) => {
        if (sqlText(query).includes('pg_try_advisory_xact_lock')) {
          return { rows: [{ acquired: lockAnswers.shift() ?? true }] };
        }
        return { rows: [], rowCount: batches.shift() ?? 0 };
      }),
    };
    db = { transaction: vi.fn().mockImplementation(async (callback) => callback(tx)) };
    getKeyValue = vi.fn().mockResolvedValue(options.retention);

    const moduleRef = await Test.createTestingModule({
      providers: [
        AuditingDataChangeRetentionService,
        { provide: TOOLS_KEY_VALUE_CONFIG, useValue: { getKeyValue } },
        { provide: DRIZZLE_CONNECTION, useValue: db },
      ],
    }).compile();

    service = moduleRef.get(AuditingDataChangeRetentionService);
  };

  const deletes = () =>
    tx.execute.mock.calls.map(([query]) => query).filter((q) => sqlText(q).includes('DELETE'));

  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
    warn = vi.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
  });

  afterEach(() => {
    vi.useRealTimers();
    warn.mockRestore();
  });

  it('runs daily, in UTC, under its own name', async () => {
    await build({ retention: 365 });

    expect(Reflect.getMetadata('SCHEDULE_CRON_OPTIONS', service.purge)).toMatchObject({
      cronTime: '0 4 * * *',
      name: 'auditing-data-change-retention',
      timeZone: 'UTC',
    });
  });

  it('runs under the declared system context', async () => {
    await build({ retention: 365, batches: [0] });
    let actor: unknown;
    db.transaction.mockImplementation(async (callback) => {
      actor = RequestContext.actor;
      return callback(tx);
    });

    await service.purge();

    expect(actor).toEqual({
      kind: REQUEST_CONTEXT_ACTOR_KIND.SYSTEM,
      id: 'auditing.data-change-retention',
    });
  });

  it.each([
    ['missing', null],
    ['undefined', undefined],
    ['non-numeric', 'abc'],
    ['numeric string', '30'],
    ['non-integer', 1.5],
    ['zero', 0],
    ['negative', -3],
    ['NaN', Number.NaN],
    ['infinite', Number.POSITIVE_INFINITY],
  ])('deletes nothing and warns naming the key when the value is %s', async (_label, value) => {
    await build({ retention: value, batches: [7] });

    const result = await service.purge();

    expect(result).toBeNull();
    expect(db.transaction).not.toHaveBeenCalled();
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0][0]).toContain('auditing.retentionDays');
  });

  it('reads the key before opening any transaction', async () => {
    await build({ retention: 365, batches: [0] });
    const order: string[] = [];
    getKeyValue.mockImplementation(async () => {
      order.push('read');
      return 365;
    });
    db.transaction.mockImplementation(async (callback) => {
      order.push('transaction');
      return callback(tx);
    });

    await service.purge();

    expect(getKeyValue).toHaveBeenCalledWith('auditing.retentionDays');
    expect(order).toEqual(['read', 'transaction']);
  });

  it('stops without deleting when another instance holds the lock', async () => {
    await build({ retention: 365, batches: [5], lockAnswers: [false] });

    const result = await service.purge();

    expect(result).toBe(0);
    expect(deletes()).toHaveLength(0);
  });

  it('deletes in batches, one transaction each, until a batch is smaller than the batch size', async () => {
    await build({ retention: 365, batches: [BATCH, BATCH, 120] });

    const result = await service.purge();

    expect(result).toBe(BATCH * 2 + 120);
    expect(db.transaction).toHaveBeenCalledTimes(3);
    expect(deletes()).toHaveLength(3);
  });

  it('stops after a batch of exactly zero rows when the previous one was full', async () => {
    await build({ retention: 365, batches: [BATCH, 0] });

    expect(await service.purge()).toBe(BATCH);
    expect(db.transaction).toHaveBeenCalledTimes(2);
  });

  it('stops mid-way when the lock is lost between batches, keeping what was deleted', async () => {
    await build({ retention: 365, batches: [BATCH], lockAnswers: [true, false] });

    expect(await service.purge()).toBe(BATCH);
    expect(deletes()).toHaveLength(1);
  });

  it('binds the cutoff and the batch size as parameters and never uses RETURNING', async () => {
    await build({ retention: 30, batches: [0] });

    await service.purge();

    const [statement] = deletes();
    const text = sqlText(statement);
    expect(text).toContain('DELETE FROM auditing_data_change');
    expect(text).not.toMatch(/returning/i);
    const params = boundParams(statement);
    expect(params).toContain(new Date(NOW.getTime() - 30 * DAY_MS).toISOString());
    expect(params).toContain(BATCH);
  });
});
