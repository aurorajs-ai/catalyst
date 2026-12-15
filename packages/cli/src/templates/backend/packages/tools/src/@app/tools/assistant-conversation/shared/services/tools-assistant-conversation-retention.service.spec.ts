import { ToolsKeyValueConfigService } from '@app/tools/key-value/shared/services/index.js';
import { DRIZZLE_CONNECTION, RequestContext } from '@aurorajs.dev/core-back';
import { Test } from '@nestjs/testing';
import { StringChunk } from 'drizzle-orm';
import type { Mock } from 'vitest';
import { ToolsAssistantConversationRetentionService } from './tools-assistant-conversation-retention.service.js';

const DAY_MS = 24 * 60 * 60 * 1000;
const NOW = new Date('2026-10-30T03:00:00Z');
const TOKEN_RETENTION_LOCK_ID = 982374871;

const isStringChunk = (chunk: unknown): chunk is StringChunk => chunk instanceof StringChunk;
const boundParams = (query: unknown): unknown[] =>
  ((query as { queryChunks?: unknown[] }).queryChunks ?? []).filter((c) => !isStringChunk(c));
const sqlText = (query: unknown): string =>
  ((query as { queryChunks?: unknown[] }).queryChunks ?? [])
    .map((chunk) => (isStringChunk(chunk) ? chunk.value : '?'))
    .join(' ');

describe('ToolsAssistantConversationRetentionService', () => {
  let service: ToolsAssistantConversationRetentionService;
  let tx: { execute: Mock };
  let db: { transaction: Mock };
  let getKeyValue: Mock;

  const build = async (options: { retention: unknown; lockAcquired?: boolean }) => {
    tx = { execute: vi.fn() };
    tx.execute
      .mockResolvedValueOnce({ rows: [{ acquired: options.lockAcquired !== false }] })
      .mockResolvedValueOnce({ rows: [], rowCount: 4 });
    db = { transaction: vi.fn().mockImplementation(async (callback) => callback(tx)) };
    getKeyValue = vi.fn().mockResolvedValue(options.retention);

    const moduleRef = await Test.createTestingModule({
      providers: [
        ToolsAssistantConversationRetentionService,
        { provide: ToolsKeyValueConfigService, useValue: { getKeyValue } },
        { provide: DRIZZLE_CONNECTION, useValue: db },
      ],
    }).compile();

    service = moduleRef.get(ToolsAssistantConversationRetentionService);
  };

  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('runs daily, in UTC, under its own name', async () => {
    await build({ retention: 90 });

    const options = Reflect.getMetadata('SCHEDULE_CRON_OPTIONS', service.purge);

    expect(options).toMatchObject({
      cronTime: '0 4 * * *',
      name: 'tools-assistant-conversation-retention',
      timeZone: 'UTC',
    });
  });

  it('runs under its declared system actor when called with no context open', async () => {
    await build({ retention: 90 });
    // Both runs lose the lock race: this test observes the context, not the purge.
    tx.execute.mockReset().mockResolvedValue({ rows: [{ acquired: false }] });
    const observed: unknown[] = [];
    getKeyValue.mockImplementation(async () => {
      observed.push({
        actor: RequestContext.actor,
        tenants: [...RequestContext.tenants],
        correlationId: RequestContext.correlationId,
      });
      return 90;
    });

    await service.purge();
    await service.purge();

    expect(observed).toEqual([
      {
        actor: { kind: 'system', id: 'tools.assistant-conversation-retention' },
        tenants: [],
        correlationId: expect.any(String),
      },
      {
        actor: { kind: 'system', id: 'tools.assistant-conversation-retention' },
        tenants: [],
        correlationId: expect.any(String),
      },
    ]);
    const [first, second] = observed as { correlationId: string }[];
    expect(first.correlationId).not.toBe(second.correlationId);
  });

  it('deletes the turns created before the cutoff of the configured days', async () => {
    await build({ retention: 90 });

    const deleted = await service.purge();

    expect(deleted).toBe(4);
    expect(getKeyValue).toHaveBeenCalledWith('tools.assistant.conversationRetentionDays');

    const deleteQuery = tx.execute.mock.calls[1][0];
    expect(sqlText(deleteQuery)).toContain('DELETE FROM tools_assistant_conversation');
    expect(sqlText(deleteQuery)).toContain('created_at <');
    expect(boundParams(deleteQuery)).toEqual([new Date(NOW.getTime() - 90 * DAY_MS).toISOString()]);
  });

  it('reads the key on every run so a changed value applies without a deploy', async () => {
    await build({ retention: 90 });
    await service.purge();

    getKeyValue.mockResolvedValue(30);
    tx.execute
      .mockResolvedValueOnce({ rows: [{ acquired: true }] })
      .mockResolvedValueOnce({ rows: [], rowCount: 1 });
    await service.purge();

    expect(getKeyValue).toHaveBeenCalledTimes(2);
    expect(boundParams(tx.execute.mock.calls[3][0])).toEqual([
      new Date(NOW.getTime() - 30 * DAY_MS).toISOString(),
    ]);
  });

  it.each([null, undefined, -5, Number.NaN])(
    'deletes nothing and opens no transaction when the retention is %s',
    async (retention) => {
      await build({ retention });

      expect(await service.purge()).toBeNull();

      expect(db.transaction).not.toHaveBeenCalled();
      expect(tx.execute).not.toHaveBeenCalled();
    },
  );

  it('takes the advisory lock of its own inside the transaction before deleting', async () => {
    await build({ retention: 90 });

    await service.purge();

    expect(db.transaction).toHaveBeenCalledTimes(1);
    const lockQuery = tx.execute.mock.calls[0][0];
    expect(sqlText(lockQuery)).toContain('pg_try_advisory_xact_lock');
    const [lockId] = boundParams(lockQuery);
    expect(lockId).toEqual(expect.any(Number));
    expect(lockId).not.toBe(TOKEN_RETENTION_LOCK_ID);
  });

  it('skips the purge when another instance holds the lock', async () => {
    await build({ retention: 90, lockAcquired: false });

    expect(await service.purge()).toBeNull();

    expect(tx.execute).toHaveBeenCalledTimes(1);
  });
});
