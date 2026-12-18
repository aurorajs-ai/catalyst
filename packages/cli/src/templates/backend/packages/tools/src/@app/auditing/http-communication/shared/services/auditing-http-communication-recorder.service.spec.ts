import { AuditingDrizzleHttpCommunicationRepository } from '@app/auditing/http-communication/infrastructure/drizzle/auditing-drizzle-http-communication.repository.js';
import { Logger } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import type { Mock } from 'vitest';
import {
  AuditingHttpCommunicationRecorder,
  RECORDER_FLUSH_INTERVAL_MS,
  RECORDER_FLUSH_THRESHOLD,
  RECORDER_INSERT_CHUNK_SIZE,
  RECORDER_MAX_BUFFERED_BYTES,
  RECORDER_MAX_BUFFERED_RECORDS,
  type AuditingHttpCommunicationRecord,
} from './auditing-http-communication-recorder.service.js';

let sequence = 0;
const record = (overrides: Partial<AuditingHttpCommunicationRecord> = {}) =>
  ({
    id: `id-${++sequence}`,
    system: 'sap',
    captureLevel: 'METADATA',
    method: 'GET',
    url: 'http://x',
    status: 200,
    durationMs: 1,
    tenantIds: [],
    correlationId: 'c1',
    requestBodyTruncated: false,
    responseBodyTruncated: false,
    startedAt: '2026-12-15T10:00:00.000Z',
    ...overrides,
  }) as AuditingHttpCommunicationRecord;

describe('AuditingHttpCommunicationRecorder', () => {
  let recorder: AuditingHttpCommunicationRecorder;
  let insert: Mock;
  let warn: ReturnType<typeof vi.spyOn>;
  let error: ReturnType<typeof vi.spyOn>;

  beforeEach(async () => {
    vi.useFakeTimers();
    insert = vi.fn().mockResolvedValue(undefined);
    warn = vi.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
    error = vi.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
    const moduleRef = await Test.createTestingModule({
      providers: [
        AuditingHttpCommunicationRecorder,
        { provide: AuditingDrizzleHttpCommunicationRepository, useValue: { insert } },
      ],
    }).compile();
    recorder = moduleRef.get(AuditingHttpCommunicationRecorder);
    recorder.onModuleInit();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('record is synchronous: nothing is written until a flush runs', () => {
    recorder.record(record());

    expect(insert).not.toHaveBeenCalled();
  });

  it('record never throws, even for a malformed record', () => {
    expect(() => recorder.record(null as never)).not.toThrow();
    expect(() => recorder.record(undefined as never)).not.toThrow();
  });

  it('flushes what is buffered every interval', async () => {
    recorder.record(record());
    recorder.record(record());

    await vi.advanceTimersByTimeAsync(RECORDER_FLUSH_INTERVAL_MS - 1);
    expect(insert).not.toHaveBeenCalled();

    await vi.advanceTimersByTimeAsync(1);
    expect(insert).toHaveBeenCalledTimes(1);
    expect(insert.mock.calls[0]![0]).toHaveLength(2);

    await vi.advanceTimersByTimeAsync(RECORDER_FLUSH_INTERVAL_MS);
    expect(insert).toHaveBeenCalledTimes(1);
  });

  it('flushes as soon as the threshold is reached, without waiting for the interval', async () => {
    for (let i = 0; i < RECORDER_FLUSH_THRESHOLD; i++) recorder.record(record());

    await vi.advanceTimersByTimeAsync(0);

    expect(insert).toHaveBeenCalledTimes(1);
    expect(insert.mock.calls[0]![0]).toHaveLength(RECORDER_FLUSH_THRESHOLD);
  });

  it('inserts in chunks, one statement each, sequentially', async () => {
    const total = RECORDER_INSERT_CHUNK_SIZE * 2 + 30;
    const running: number[] = [];
    let concurrent = 0;
    insert.mockImplementation(async () => {
      concurrent++;
      running.push(concurrent);
      await new Promise((resolve) => setTimeout(resolve, 5));
      concurrent--;
    });
    for (let i = 0; i < total; i++) recorder.record(record());

    await vi.advanceTimersByTimeAsync(RECORDER_FLUSH_INTERVAL_MS + 100);

    expect(insert.mock.calls.map((call) => call[0].length)).toEqual([
      RECORDER_INSERT_CHUNK_SIZE,
      RECORDER_INSERT_CHUNK_SIZE,
      30,
    ]);
    expect(Math.max(...running)).toBe(1);
  });

  it('runs a single flush at a time: a second request while one is in flight inserts nothing', async () => {
    let release!: () => void;
    insert.mockImplementationOnce(() => new Promise<void>((resolve) => (release = resolve)));
    recorder.record(record());
    const first = recorder.flush();
    recorder.record(record());

    const second = recorder.flush();
    expect(insert).toHaveBeenCalledTimes(1);

    release();
    await first;
    await second;
    expect(insert).toHaveBeenCalledTimes(1);

    await recorder.flush();
    expect(insert).toHaveBeenCalledTimes(2);
  });

  /**
   * The threshold flush drains the buffer as soon as it fills, so a test that needs a full buffer
   * parks a flush first: while its insert is pending, new records accumulate.
   */
  const accumulateWhileBusy = async (fill: () => void): Promise<void> => {
    let release!: () => void;
    insert.mockImplementationOnce(() => new Promise<void>((resolve) => (release = resolve)));
    for (let i = 0; i < RECORDER_FLUSH_THRESHOLD; i++) recorder.record(record());
    fill();
    release();
    await recorder.flush();
    insert.mockClear();
  };

  it('drops records beyond the record bound and warns once per flush with the count', async () => {
    await accumulateWhileBusy(() => {
      for (let i = 0; i < RECORDER_MAX_BUFFERED_RECORDS + 8; i++) recorder.record(record());
    });

    await recorder.flush();

    const dropWarnings = warn.mock.calls.filter((call) => /dropped/i.test(String(call[0])));
    expect(dropWarnings).toHaveLength(1);
    expect(String(dropWarnings[0]![0])).toContain('Dropped 8 ');
    const inserted = insert.mock.calls.reduce((n, call) => n + call[0].length, 0);
    expect(inserted).toBe(RECORDER_MAX_BUFFERED_RECORDS);

    warn.mockClear();
    await recorder.flush();
    expect(warn).not.toHaveBeenCalled();
  });

  it('drops a record when the buffered bodies would exceed the byte bound', async () => {
    const body = 'x'.repeat(60_000);
    const fits = Math.floor(RECORDER_MAX_BUFFERED_BYTES / 120_000);
    await accumulateWhileBusy(() => {
      for (let i = 0; i < fits + 5; i++) {
        recorder.record(record({ requestBody: body, responseBody: body }));
      }
    });

    await recorder.flush();

    const inserted = insert.mock.calls.reduce((n, call) => n + call[0].length, 0);
    expect(inserted).toBe(fits);
    expect(warn.mock.calls.some((call) => /Dropped 5 /.test(String(call[0])))).toBe(true);
  });

  it('logs a failed insert, drops that chunk and keeps inserting the next ones', async () => {
    await accumulateWhileBusy(() => {
      for (let i = 0; i < RECORDER_INSERT_CHUNK_SIZE + 5; i++) recorder.record(record());
    });
    insert.mockRejectedValueOnce(new Error('db down'));

    await expect(recorder.flush()).resolves.toBeUndefined();

    expect(insert).toHaveBeenCalledTimes(2);
    expect(error).toHaveBeenCalledTimes(1);
    expect(String(error.mock.calls[0]![0])).toContain(String(RECORDER_INSERT_CHUNK_SIZE));
  });

  it('logs the count and the driver code of a failed insert, never the query or its parameters', async () => {
    recorder.record(record({ requestBody: 'SECRET-BODY-VALUE' }));
    const failure = Object.assign(
      new Error('Failed query: insert into t values ($1) params: SECRET-BODY-VALUE'),
      { cause: { code: '22P05', constraint: 'some_check', message: 'unsupported Unicode escape' } },
    );
    insert.mockRejectedValueOnce(failure);

    await recorder.flush();

    const logged = String(error.mock.calls[0]![0]);
    expect(logged).not.toContain('SECRET-BODY-VALUE');
    expect(logged).not.toContain('Failed query');
    expect(logged).toContain('1 HTTP communication record');
    expect(logged).toContain('22P05');
    expect(logged).toContain('some_check');
  });

  it('beforeApplicationShutdown stops the timer and flushes what is pending', async () => {
    recorder.record(record());

    await recorder.beforeApplicationShutdown();

    expect(insert).toHaveBeenCalledTimes(1);
    recorder.record(record());
    await vi.advanceTimersByTimeAsync(RECORDER_FLUSH_INTERVAL_MS * 3);
    expect(insert).toHaveBeenCalledTimes(1);
  });

  it('shutdown waits for a flush already in flight and then flushes the rest', async () => {
    let release!: () => void;
    insert.mockImplementationOnce(() => new Promise<void>((resolve) => (release = resolve)));
    recorder.record(record());
    void recorder.flush();
    recorder.record(record());

    const shutdown = recorder.beforeApplicationShutdown();
    release();
    await shutdown;

    expect(insert).toHaveBeenCalledTimes(2);
  });
});
