import { DATA_CHANGE_RETENTION_LOCK_ID } from '@app/auditing/data-change/shared/services/auditing-data-change-retention.service.js';
import { AUDITING_PURGE_BATCH_SIZE } from '@app/auditing/shared/functions/auditing-purge-expired.function.js';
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
  AuditingHttpCommunicationRetentionService,
  HTTP_COMMUNICATION_RETENTION_LOCK_ID,
} from './auditing-http-communication-retention.service.js';

const DAY_MS = 24 * 60 * 60 * 1000;
const NOW = new Date('2026-12-15T04:30:00Z');
const BATCH = AUDITING_PURGE_BATCH_SIZE;
const KEY = 'auditing.httpCommunication.retentionDays';

const isStringChunk = (chunk: unknown): chunk is StringChunk => chunk instanceof StringChunk;
const chunks = (query: unknown): unknown[] =>
  (query as { queryChunks?: unknown[] }).queryChunks ?? [];
const boundParams = (query: unknown): unknown[] => chunks(query).filter((c) => !isStringChunk(c));
const sqlText = (query: unknown): string =>
  chunks(query)
    .map((chunk) => (isStringChunk(chunk) ? String(chunk.value) : '?'))
    .join('');

describe('AuditingHttpCommunicationRetentionService', () => {
  let service: AuditingHttpCommunicationRetentionService;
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
        AuditingHttpCommunicationRetentionService,
        { provide: TOOLS_KEY_VALUE_CONFIG, useValue: { getKeyValue } },
        { provide: DRIZZLE_CONNECTION, useValue: db },
      ],
    }).compile();

    service = moduleRef.get(AuditingHttpCommunicationRetentionService);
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

  it('runs daily at 04:30 UTC under its own name', async () => {
    await build({ retention: 30 });

    expect(Reflect.getMetadata('SCHEDULE_CRON_OPTIONS', service.purge)).toMatchObject({
      cronTime: '30 4 * * *',
      name: 'auditing-http-communication-retention',
      timeZone: 'UTC',
    });
  });

  it('runs under the declared system context', async () => {
    await build({ retention: 30, batches: [0] });
    let actor: unknown;
    db.transaction.mockImplementation(async (callback) => {
      actor = RequestContext.actor;
      return callback(tx);
    });

    await service.purge();

    expect(actor).toEqual({
      kind: REQUEST_CONTEXT_ACTOR_KIND.SYSTEM,
      id: 'auditing.http-communication-retention',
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
    expect(warn.mock.calls[0]![0]).toContain(KEY);
  });

  it('reads its own key, not the data-change one, before opening any transaction', async () => {
    await build({ retention: 30, batches: [0] });
    const order: string[] = [];
    getKeyValue.mockImplementation(async () => {
      order.push('read');
      return 30;
    });
    db.transaction.mockImplementation(async (callback) => {
      order.push('transaction');
      return callback(tx);
    });

    await service.purge();

    expect(getKeyValue).toHaveBeenCalledWith(KEY);
    expect(order).toEqual(['read', 'transaction']);
  });

  it('stops without deleting when another instance holds the lock', async () => {
    await build({ retention: 30, batches: [5], lockAnswers: [false] });

    const result = await service.purge();

    expect(result).toBe(0);
    expect(deletes()).toHaveLength(0);
  });

  it('deletes in batches until a batch is smaller than the batch size', async () => {
    await build({ retention: 30, batches: [BATCH, BATCH, 120] });

    const result = await service.purge();

    expect(result).toBe(BATCH * 2 + 120);
    expect(db.transaction).toHaveBeenCalledTimes(3);
    expect(deletes()).toHaveLength(3);
  });

  it('takes its own advisory lock, distinct from the data-change one', async () => {
    await build({ retention: 30, batches: [0] });

    await service.purge();

    const lockQuery = tx.execute.mock.calls
      .map(([query]) => query)
      .find((q) => sqlText(q).includes('pg_try_advisory_xact_lock'));
    expect(boundParams(lockQuery)).toEqual([HTTP_COMMUNICATION_RETENTION_LOCK_ID]);
    expect(HTTP_COMMUNICATION_RETENTION_LOCK_ID).not.toBe(DATA_CHANGE_RETENTION_LOCK_ID);
  });

  it('deletes from the communication table with the cutoff and batch size bound, never RETURNING', async () => {
    await build({ retention: 30, batches: [0] });

    await service.purge();

    const [statement] = deletes();
    const text = sqlText(statement);
    expect(text).toContain('DELETE FROM auditing_http_communication');
    expect(text).not.toContain('auditing_data_change');
    expect(text).not.toMatch(/returning/i);
    const params = boundParams(statement);
    expect(params).toContain(new Date(NOW.getTime() - 30 * DAY_MS).toISOString());
    expect(params).toContain(BATCH);
  });
});
