import { DRIZZLE_CONNECTION, RequestContext } from '@aurorajs.dev/core-back';
import { Test } from '@nestjs/testing';
import type { SQL } from 'drizzle-orm';
import { PgDialect } from 'drizzle-orm/pg-core';
import { OAuthBrowserSessionPurgeService } from './o-auth-browser-session-purge.service.js';
import { OAuthBrowserSessionService } from './o-auth-browser-session.service.js';

const dialect = new PgDialect();

const row = (id: string) => ({
  id,
  refreshToken: `refresh-of-${id}`,
  impersonationAccessToken: null,
});

describe('OAuthBrowserSessionPurgeService', () => {
  let service: OAuthBrowserSessionPurgeService;
  /** What happened, in order: the statements and the revocations. */
  let events: string[];
  /** The batches that the claim gives, one per call. */
  let batches: Array<ReturnType<typeof row>[]>;
  let actors: unknown[];
  const revokeTokens = vi.fn();
  const db = {
    execute: vi.fn(async (query: SQL) => {
      const { sql, params } = dialect.sqlToQuery(query);
      actors.push(RequestContext.actor);
      if (sql.trim().startsWith('UPDATE')) {
        events.push('claim');
        return { rows: batches.shift() ?? [] };
      }
      events.push(params.length ? `delete ${params.join(',')}` : 'delete ended');
      return { rows: [], rowCount: params.length || 2 };
    }),
    transaction: vi.fn(),
  };

  beforeEach(async () => {
    events = [];
    batches = [];
    actors = [];
    db.execute.mockClear();
    revokeTokens.mockReset().mockImplementation(async (tokens) => {
      events.push(`revoke ${tokens.refreshToken}`);
    });

    const module = await Test.createTestingModule({
      providers: [
        OAuthBrowserSessionPurgeService,
        { provide: DRIZZLE_CONNECTION, useValue: db },
        { provide: OAuthBrowserSessionService, useValue: { revokeTokens } },
      ],
    }).compile();
    service = module.get(OAuthBrowserSessionPurgeService);
  });

  afterEach(() => vi.useRealTimers());

  it('deletes the ended sessions, and revokes each expired one before it deletes it', async () => {
    batches = [[row('a'), row('b')], [row('c')]];

    await expect(service.purge()).resolves.toEqual({ ended: 2, expired: 3 });

    expect(events).toEqual([
      'delete ended',
      'claim',
      'revoke refresh-of-a',
      'revoke refresh-of-b',
      'delete a,b',
      'claim',
      'revoke refresh-of-c',
      'delete c',
      'claim',
    ]);
    expect(db.transaction).not.toHaveBeenCalled();
  });

  it('claims with one statement that no other instance can repeat', async () => {
    await service.purge();

    const claim = dialect.sqlToQuery(db.execute.mock.calls[1][0]).sql;
    expect(claim).toContain('SET is_revoked = true');
    expect(claim).toContain('is_revoked = false AND expires_at < now()');
    expect(claim).toContain('FOR UPDATE SKIP LOCKED');
  });

  it('claims no more sessions after five minutes, and leaves them for the next run', async () => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-23T03:00:00.000Z') });
    batches = [[row('a')], [row('b')]];
    revokeTokens.mockImplementation(async () => {
      vi.setSystemTime(new Date('2026-12-23T03:05:00.000Z'));
    });

    await expect(service.purge()).resolves.toEqual({ ended: 2, expired: 1 });

    expect(events).toEqual(['delete ended', 'claim', 'delete a']);
  });

  it('runs under its own system actor', async () => {
    await service.purge();

    expect(actors[0]).toMatchObject({ id: 'o-auth.browser-session-purge' });
  });
});
