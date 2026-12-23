import { DRIZZLE_CONNECTION } from '@aurorajs.dev/core-back';
import { Test } from '@nestjs/testing';
import type { SQL } from 'drizzle-orm';
import { PgDialect } from 'drizzle-orm/pg-core';
import type { Mock } from 'vitest';
import { OAuthBrowserSessionService } from '../../browser-session/o-auth-browser-session.service.js';
import { OAuthRevokeAccountSessionsService } from './o-auth-revoke-account-sessions.service.js';

const dialect = new PgDialect();

/** Serializes a drizzle `sql` object exactly as it would reach Postgres. */
const compiled = (query: SQL): { sql: string; params: unknown[] } => dialect.sqlToQuery(query);

describe('OAuthRevokeAccountSessionsService', () => {
  let service: OAuthRevokeAccountSessionsService;
  let tx: { execute: Mock };
  let db: { transaction: Mock };
  let sessionService: { revokeImpersonation: Mock };

  beforeEach(async () => {
    tx = { execute: vi.fn().mockResolvedValue({ rows: [], rowCount: 0 }) };
    db = { transaction: vi.fn().mockImplementation(async (callback) => callback(tx)) };

    sessionService = { revokeImpersonation: vi.fn().mockResolvedValue(undefined) };

    const moduleRef = await Test.createTestingModule({
      providers: [
        OAuthRevokeAccountSessionsService,
        { provide: DRIZZLE_CONNECTION, useValue: db },
        { provide: OAuthBrowserSessionService, useValue: sessionService },
      ],
    }).compile();

    service = moduleRef.get(OAuthRevokeAccountSessionsService);
  });

  it('revokes access rows, their refresh rows and session rows of the accounts in ONE transaction', async () => {
    await service.main(['account-1', 'account-2']);

    expect(db.transaction).toHaveBeenCalledTimes(1);
    expect(tx.execute).toHaveBeenCalledTimes(6);

    const statements = tx.execute.mock.calls.map(([query]) => compiled(query as SQL));
    const touching = (table: string) =>
      statements.find((statement) => statement.sql.startsWith(`UPDATE ${table} `));

    const access = touching('o_auth_access_token');
    const refresh = touching('o_auth_refresh_token');
    const session = touching('o_auth_session');

    expect(access?.sql).toContain('is_revoked = true');
    expect(access?.sql).toContain('account_id IN ($1, $2)');
    expect(access?.params).toEqual(['account-1', 'account-2']);

    // Refresh rows carry no account id: they are reached through the access rows of the accounts.
    expect(refresh?.sql).toContain('is_revoked = true');
    expect(refresh?.sql).toContain('access_token_id IN (SELECT id FROM o_auth_access_token');
    expect(refresh?.params).toEqual(['account-1', 'account-2']);

    expect(session?.sql).toContain('is_revoked = true');
    expect(session?.sql).toContain('account_id IN ($1, $2)');
    expect(session?.params).toEqual(['account-1', 'account-2']);
  });

  it('revokes the browser sessions of the accounts and returns those that impersonate one to their operator', async () => {
    await service.main(['account-1', 'account-2']);

    const statements = tx.execute.mock.calls
      .map(([query]) => compiled(query as SQL))
      .filter((statement) => statement.sql.startsWith('UPDATE o_auth_browser_session '));
    const restored = statements.find((statement) =>
      statement.sql.includes('impersonated_account_id IN ($1, $2)'),
    );
    const revoked = statements.find((statement) => /WHERE account_id IN/.test(statement.sql));

    expect(revoked?.sql).toContain('SET is_revoked = true');
    expect(revoked?.params).toEqual(['account-1', 'account-2']);
    for (const cleared of [
      'impersonated_account_id = NULL',
      'impersonation_access_token = NULL',
      'impersonation_expires_at = NULL',
      'identity_key = ',
    ]) {
      expect(restored?.sql).toContain(cleared);
    }
    expect(restored?.sql).not.toContain('is_revoked');
    expect(restored?.params).toEqual(['account-1', 'account-2']);
  });

  it('spends the unused authorization codes of the accounts, so none can open a new session', async () => {
    await service.main(['account-1', 'account-2']);

    const code = tx.execute.mock.calls
      .map(([query]) => compiled(query as SQL))
      .find((statement) => statement.sql.startsWith('UPDATE o_auth_authorization_code '));

    expect(code?.sql).toContain('is_used = true');
    expect(code?.sql).toContain('account_id IN ($1, $2)');
    expect(code?.params).toEqual(['account-1', 'account-2']);
  });

  it('spends the codes before it revokes the tokens, so an exchange cannot slip in between', async () => {
    await service.main(['account-1']);

    const first = compiled(tx.execute.mock.calls[0][0] as SQL);
    expect(first.sql).toMatch(/^UPDATE o_auth_authorization_code /);
  });

  it('runs every statement on the transaction handle, never on the bare connection', async () => {
    await service.main(['account-1']);

    expect(tx.execute).toHaveBeenCalledTimes(6);
    expect(db).not.toHaveProperty('execute');
  });

  it('joins the transaction of the caller instead of opening another one', async () => {
    const callerTx = { execute: vi.fn().mockResolvedValue({ rows: [] }) };

    await service.main(['account-1'], { transaction: callerTx });

    expect(callerTx.execute).toHaveBeenCalledTimes(6);
    expect(db.transaction).not.toHaveBeenCalled();
  });

  /** The rows that the browser session revocation returns. */
  const endingSessions = (rows: Array<{ impersonationAccessToken: string | null }>) =>
    vi.fn(async (query: SQL) => ({
      rows: /^UPDATE o_auth_browser_session SET is_revoked/.test(compiled(query).sql) ? rows : [],
    }));

  it('revokes the impersonation token of every browser session that it ends', async () => {
    tx.execute = endingSessions([
      { impersonationAccessToken: 'encrypted-one' },
      { impersonationAccessToken: null },
      { impersonationAccessToken: 'encrypted-two' },
    ]);

    await service.main(['account-1']);

    expect(sessionService.revokeImpersonation.mock.calls.map(([row]) => row)).toEqual([
      { impersonationAccessToken: 'encrypted-one' },
      { impersonationAccessToken: null },
      { impersonationAccessToken: 'encrypted-two' },
    ]);
  });

  it('never waits for that revocation, which needs its own connection', async () => {
    const callerTx = { execute: endingSessions([{ impersonationAccessToken: 'encrypted-one' }]) };
    sessionService.revokeImpersonation.mockReturnValue(new Promise(() => {}));

    await service.main(['account-1'], { transaction: callerTx });

    expect(sessionService.revokeImpersonation).toHaveBeenCalledTimes(1);
  });

  it('revokes no impersonation token when the account revocation fails', async () => {
    const rows = endingSessions([{ impersonationAccessToken: 'encrypted-one' }]);
    tx.execute = vi.fn(async (query: SQL) => {
      if (compiled(query).sql.includes('impersonated_account_id IN')) throw new Error('db down');
      return rows(query);
    });

    await expect(service.main(['account-1'])).rejects.toThrow('db down');

    expect(sessionService.revokeImpersonation).not.toHaveBeenCalled();
  });

  it('does nothing for an empty account list', async () => {
    await service.main([]);

    expect(db.transaction).not.toHaveBeenCalled();
  });

  it('propagates a failure so the caller sees it (the transaction rolls back)', async () => {
    tx.execute.mockRejectedValueOnce(new Error('db down'));

    await expect(service.main(['account-1'])).rejects.toThrow('db down');
  });
});
