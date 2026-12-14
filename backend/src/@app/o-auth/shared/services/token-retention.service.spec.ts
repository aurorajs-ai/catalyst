// Raw-SQL contract over DRIZZLE_CONNECTION (design D3c): advisory lock + 4 DELETEs run via
// `tx.execute(sql...)` inside ONE `db.transaction`, counts read from pg's rowCount.
import { DRIZZLE_CONNECTION, RequestContext } from '@aurorajs.dev/core-back';
import { ConfigService } from '@nestjs/config';
import { Test, TestingModule } from '@nestjs/testing';
import { StringChunk } from 'drizzle-orm';
import type { Mock } from 'vitest';
import { TokenRetentionService } from './token-retention.service.js';

// Drizzle `sql` tagged templates produce queryChunks mixing StringChunk (static
// text) and the interpolated values themselves (raw primitives at construction
// time; parameterization happens at serialization). `instanceof` instead of the
// chunk's shape: the shape of `StringChunk.value` is a drizzle internal.
const isStringChunk = (chunk: unknown): chunk is StringChunk => chunk instanceof StringChunk;

/** Extract interpolated (to-be-bound) values from a drizzle `sql` tagged-template object. */
const boundParams = (query: unknown): unknown[] => {
  const chunks = (query as { queryChunks?: unknown[] }).queryChunks ?? [];
  return chunks.filter((chunk) => !isStringChunk(chunk));
};

/** Flatten a drizzle `sql` object's static text for containment assertions. */
const sqlText = (query: unknown): string => {
  const chunks = (query as { queryChunks?: unknown[] }).queryChunks ?? [];
  return chunks.map((chunk) => (isStringChunk(chunk) ? chunk.value : '?')).join(' ');
};

describe('TokenRetentionService', () => {
  let service: TokenRetentionService;
  let tx: { execute: Mock };
  let db: { transaction: Mock };

  const buildModule = async (
    env: Record<string, string | number> = {},
    options: { lockAcquired?: boolean } = {},
  ): Promise<void> => {
    const lockAcquired = options.lockAcquired !== false;

    tx = { execute: vi.fn() };
    // Call 1 = advisory lock SELECT; calls 2..5 = the four DELETEs (refresh/access/session/credential).
    // Refresh runs BEFORE access so the access DELETE's NOT EXISTS guard sees the post-purge refresh rows.
    tx.execute
      .mockResolvedValueOnce({ rows: [{ acquired: lockAcquired }] })
      .mockResolvedValueOnce({ rows: [], rowCount: 5 })
      .mockResolvedValueOnce({ rows: [], rowCount: 3 })
      .mockResolvedValueOnce({ rows: [], rowCount: 7 })
      .mockResolvedValueOnce({ rows: [], rowCount: 12 });

    db = { transaction: vi.fn().mockImplementation(async (cb) => cb(tx)) };

    const config = {
      get: vi.fn((key: string, fallback?: unknown) =>
        env[key] !== undefined ? env[key] : fallback,
      ),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TokenRetentionService,
        { provide: ConfigService, useValue: config },
        { provide: DRIZZLE_CONNECTION, useValue: db },
      ],
    }).compile();

    service = module.get(TokenRetentionService);
  };

  it('runs under its declared system actor when called with no context open', async () => {
    await buildModule();
    // Both runs lose the lock race: this test observes the context, not the purge.
    tx.execute.mockReset().mockResolvedValue({ rows: [{ acquired: false }] });
    const observed: unknown[] = [];
    db.transaction.mockImplementation(async (cb) => {
      observed.push({
        actor: RequestContext.actor,
        tenants: [...RequestContext.tenants],
        correlationId: RequestContext.correlationId,
      });
      return cb(tx);
    });

    await service.purge();
    await service.purge();

    expect(observed).toEqual([
      {
        actor: { kind: 'system', id: 'o-auth.token-retention' },
        tenants: [],
        correlationId: expect.any(String),
      },
      {
        actor: { kind: 'system', id: 'o-auth.token-retention' },
        tenants: [],
        correlationId: expect.any(String),
      },
    ]);
    const [first, second] = observed as { correlationId: string }[];
    expect(first.correlationId).not.toBe(second.correlationId);
  });

  it('purges all four tables with default cutoffs (7d / 7d / 7d / 90d) when lock is acquired', async () => {
    await buildModule();
    const before = Date.now();

    const result = await service.purge();

    expect(result).toEqual({ access: 3, refresh: 5, session: 7, credential: 12 });
    expect(db.transaction).toHaveBeenCalledTimes(1);
    expect(tx.execute).toHaveBeenCalledTimes(5);

    // Call 1 — advisory lock inside the SAME transaction, lock id as a bound param.
    const lockQuery = tx.execute.mock.calls[0][0];
    expect(sqlText(lockQuery)).toContain('pg_try_advisory_xact_lock');
    expect(boundParams(lockQuery)).toEqual([expect.any(Number)]);

    // Call 3 — access token DELETE with cutoff ≈ now - 7d as a bound param.
    const accessQuery = tx.execute.mock.calls[2][0];
    expect(sqlText(accessQuery)).toContain('o_auth_access_token');
    expect(sqlText(accessQuery)).toContain('expires_at');
    const [accessCutoff] = boundParams(accessQuery) as [string];
    const accessCutoffMs = new Date(accessCutoff).getTime();
    expect(accessCutoffMs).toBeGreaterThanOrEqual(before - 7 * 24 * 60 * 60 * 1000 - 5);
    expect(accessCutoffMs).toBeLessThanOrEqual(Date.now() - 7 * 24 * 60 * 60 * 1000 + 5);
  });

  it('skips purge when another instance holds the advisory lock', async () => {
    await buildModule({}, { lockAcquired: false });

    const result = await service.purge();

    expect(result).toBeNull();
    expect(db.transaction).toHaveBeenCalledTimes(1);
    // Only the lock SELECT ran — no DELETE was issued.
    expect(tx.execute).toHaveBeenCalledTimes(1);
  });

  it('respects custom retention days from env vars', async () => {
    await buildModule({
      OAUTH_ACCESS_TOKEN_RETENTION_DAYS: 30,
      OAUTH_REFRESH_TOKEN_RETENTION_DAYS: 60,
      OAUTH_SESSION_RETENTION_DAYS: 14,
      OAUTH_CREDENTIAL_RETENTION_DAYS: 365,
    });
    const before = Date.now();

    await service.purge();

    const [refreshCutoff] = boundParams(tx.execute.mock.calls[1][0]) as [string];
    const [accessCutoff] = boundParams(tx.execute.mock.calls[2][0]) as [string];
    const [sessionCutoff] = boundParams(tx.execute.mock.calls[3][0]) as [string];
    const [credentialCutoff] = boundParams(tx.execute.mock.calls[4][0]) as [string];

    expect(new Date(accessCutoff).getTime()).toBeCloseTo(before - 30 * 24 * 60 * 60 * 1000, -3);
    expect(new Date(refreshCutoff).getTime()).toBeCloseTo(before - 60 * 24 * 60 * 60 * 1000, -3);
    expect(new Date(sessionCutoff).getTime()).toBeCloseTo(before - 14 * 24 * 60 * 60 * 1000, -3);
    expect(new Date(credentialCutoff).getTime()).toBeCloseTo(
      before - 365 * 24 * 60 * 60 * 1000,
      -3,
    );
  });

  it('uses `expires_at` for tokens and sessions and `created_at` for credentials', async () => {
    await buildModule();

    await service.purge();

    expect(sqlText(tx.execute.mock.calls[1][0])).toContain('expires_at');
    expect(sqlText(tx.execute.mock.calls[2][0])).toContain('expires_at');
    expect(sqlText(tx.execute.mock.calls[3][0])).toContain('o_auth_session');
    expect(sqlText(tx.execute.mock.calls[3][0])).toContain('expires_at');
    expect(sqlText(tx.execute.mock.calls[4][0])).toContain('created_at');
    expect(sqlText(tx.execute.mock.calls[4][0])).toContain('o_auth_credential');
  });

  it('deletes refresh rows BEFORE access rows, and the access DELETE spares rows a refresh row still references', async () => {
    await buildModule();

    await service.purge();

    const refreshSql = sqlText(tx.execute.mock.calls[1][0]);
    const accessSql = sqlText(tx.execute.mock.calls[2][0]);

    expect(refreshSql).toContain('DELETE FROM o_auth_refresh_token');
    expect(accessSql).toContain('DELETE FROM o_auth_access_token');
    expect(accessSql).toContain('NOT EXISTS');
    expect(accessSql).toContain('o_auth_refresh_token');
    expect(accessSql).toContain('access_token_id');
  });
});
