/**
 * E2E — renewal of a browser session by two backend instances (change `adopt-full-bff-browser-session`).
 *
 * The conditional `UPDATE` of the lease decides that one grant runs, and only PostgreSQL can prove
 * it. Two session services run on two pools of one database, with a counted issuer. No
 * application boot: the flow under test is the service and its persistence.
 */
import {
  OAuthCreateBrowserSessionHandler,
  OAuthCreateBrowserSessionService,
  OAuthDrizzleBrowserSessionRepository,
  OAuthFindBrowserSessionByIdService,
  OAuthFindBrowserSessionService,
  OAuthUpdateBrowserSessionByIdHandler,
  OAuthUpdateBrowserSessionByIdService,
} from '@app/o-auth/browser-session/index.js';
import {
  OAuthBrowserSessionIssuerService,
  OAuthBrowserSessionService,
  type OAuthBrowserSessionRefreshResult,
} from '@app/o-auth/flows/index.js';
import { DRIZZLE_CONNECTION, DrizzleCriteria } from '@aurorajs.dev/core-back';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Test, TestingModule } from '@nestjs/testing';
import { sql } from 'drizzle-orm';
import { drizzle, type NodePgDatabase } from 'drizzle-orm/node-postgres';
import { generateKeyPairSync, randomUUID } from 'node:crypto';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { Pool } from 'pg';

const CLIENT = { ipAddress: null, userAgent: 'e2e' };
const ACCOUNT_ID = randomUUID();
const GRANT_MS = 500;

/** Counts the grants and remembers what the database did while the last one was open. */
class CountedIssuer {
  readonly presented: string[] = [];
  readonly revoked: string[] = [];
  openTransactions = -1;
  duringGrant: () => Promise<void> = async () => undefined;
  observer!: NodePgDatabase;

  async refresh(refreshToken: string): Promise<OAuthBrowserSessionRefreshResult> {
    this.presented.push(refreshToken);
    const turn = this.presented.length;
    await sleep(GRANT_MS);
    const { rows } = await this.observer.execute<{ count: string }>(sql`
      SELECT count(*) FROM pg_stat_activity
      WHERE datname = current_database() AND state LIKE 'idle in transaction%'
    `);
    this.openTransactions = Number(rows[0].count);
    await this.duringGrant();

    return {
      kind: 'granted',
      accessToken: `header.access.${turn}`,
      refreshToken: `refresh-${turn}`,
      expiresIn: 300,
    };
  }

  async revoke(refreshToken: string): Promise<void> {
    this.revoked.push(refreshToken);
  }
}

describe('o-auth — browser session renewal across instances (e2e)', () => {
  const issuer = new CountedIssuer();
  const modules: TestingModule[] = [];
  const pools: Pool[] = [];
  const services: OAuthBrowserSessionService[] = [];
  let db: NodePgDatabase;
  let keysDir: string;

  const buildInstance = async () => {
    const module = await Test.createTestingModule({
      imports: [ConfigModule.forRoot({ envFilePath: ['.env'] })],
      providers: [
        {
          provide: DRIZZLE_CONNECTION,
          inject: [ConfigService],
          useFactory: (config: ConfigService) => {
            const pool = new Pool({
              host: config.get<string>('DATABASE_HOST'),
              port: Number(config.get<string>('DATABASE_PORT', '5432')),
              user: config.get<string>('DATABASE_USER'),
              password: config.get<string>('DATABASE_PASSWORD'),
              database: config.get<string>('DATABASE_SCHEMA'),
            });
            pools.push(pool);
            return drizzle({ client: pool });
          },
        },
        DrizzleCriteria,
        OAuthDrizzleBrowserSessionRepository,
        OAuthBrowserSessionService,
        OAuthCreateBrowserSessionHandler,
        OAuthCreateBrowserSessionService,
        OAuthFindBrowserSessionByIdService,
        OAuthFindBrowserSessionService,
        OAuthUpdateBrowserSessionByIdHandler,
        OAuthUpdateBrowserSessionByIdService,
        { provide: EventEmitter2, useValue: { emit: () => true } },
        { provide: OAuthBrowserSessionIssuerService, useValue: issuer },
      ],
    }).compile();

    modules.push(module);
    services.push(module.get(OAuthBrowserSessionService));
    return module.get<NodePgDatabase>(DRIZZLE_CONNECTION);
  };

  beforeAll(async () => {
    keysDir = mkdtempSync(join(tmpdir(), 'browser-session-e2e-'));
    const { publicKey, privateKey } = generateKeyPairSync('rsa', {
      modulusLength: 2048,
      publicKeyEncoding: { type: 'spki', format: 'pem' },
      privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
    });
    writeFileSync(join(keysDir, 'public.pem'), publicKey);
    writeFileSync(join(keysDir, 'private.pem'), privateKey);
    process.env.OAUTH_PUBLIC_KEY_PATH = join(keysDir, 'public.pem');
    process.env.OAUTH_PRIVATE_KEY_PATH = join(keysDir, 'private.pem');

    db = await buildInstance();
    await buildInstance();
    issuer.observer = db;
  });

  beforeEach(() => {
    issuer.presented.length = 0;
    issuer.revoked.length = 0;
    issuer.openTransactions = -1;
    issuer.duringGrant = async () => undefined;
  });

  afterAll(async () => {
    await db.execute(sql`DELETE FROM o_auth_browser_session WHERE account_id = ${ACCOUNT_ID}`);
    for (const module of modules) await module.close();
    for (const pool of pools) await pool.end();
    rmSync(keysDir, { recursive: true, force: true });
  });

  const openStale = () =>
    services[0].open({
      accountId: ACCOUNT_ID,
      accessToken: 'header.access.0',
      refreshToken: 'refresh-0',
      expiresIn: 0,
    });

  const rowOf = async (identityKey: string) => {
    const { rows } = await db.execute<Record<string, unknown>>(
      sql`SELECT * FROM o_auth_browser_session WHERE identity_key = ${identityKey}`,
    );
    return rows[0];
  };

  const tenRequests = (sessionToken: string) =>
    Promise.all(
      Array.from({ length: 10 }, (_, index) =>
        services[index % services.length].resolve(sessionToken, CLIENT),
      ),
    );

  it('gives one grant for ten concurrent requests of two instances', async () => {
    const { sessionToken, identityKey } = await openStale();
    const before = await rowOf(identityKey);

    const resolutions = await tenRequests(sessionToken);

    expect(issuer.presented).toEqual(['refresh-0']);
    expect(resolutions).toEqual(
      Array(10).fill({
        kind: 'resolved',
        session: {
          accessToken: 'header.access.1',
          accountId: ACCOUNT_ID,
          actorAccountId: null,
          identityKey,
          expiresAt: expect.any(Date),
        },
      }),
    );
    const after = await rowOf(identityKey);
    expect(after.renewal_lease_expires_at).toBeNull();
    expect(after.expires_at).toEqual(before.expires_at);
    expect(JSON.stringify(after)).not.toMatch(/header\.access|refresh-[0-9]/);
    expect(JSON.stringify(after)).not.toContain(sessionToken);
  });

  it('holds no transaction open during the grant', async () => {
    const { sessionToken } = await openStale();

    await services[0].resolve(sessionToken, CLIENT);

    expect(issuer.openTransactions).toBe(0);
  });

  it('restores the operator once for five concurrent requests of two instances', async () => {
    const { sessionToken, identityKey } = await services[0].open({
      accountId: ACCOUNT_ID,
      accessToken: 'header.access.0',
      refreshToken: 'refresh-0',
      expiresIn: 300,
    });
    const started = await services[0].startImpersonation(sessionToken, identityKey, {
      accountId: randomUUID(),
      accessToken: 'impersonated',
      expiresIn: 0,
    });
    const replacements = modules.map((module) =>
      vi.spyOn(module.get(OAuthDrizzleBrowserSessionRepository), 'replaceIdentity'),
    );

    const resolutions = await Promise.all(
      Array.from({ length: 5 }, (_, index) =>
        services[index % services.length].resolve(sessionToken, CLIENT),
      ),
    );

    const attempts = await Promise.all(
      replacements.flatMap((spy) => spy.mock.results.map((result) => result.value)),
    );
    expect(attempts.length).toBeGreaterThan(1);
    expect(attempts.filter(Boolean)).toHaveLength(1);
    const key = (await rowOf(attempts.find(Boolean)!.identityKey)).identity_key;
    expect([identityKey, started!.identityKey]).not.toContain(key);
    expect(resolutions).toEqual(
      Array(5).fill({
        kind: 'resolved',
        session: {
          accessToken: 'header.access.0',
          accountId: ACCOUNT_ID,
          actorAccountId: null,
          identityKey: key,
          expiresAt: expect.any(Date),
        },
      }),
    );
    expect(issuer.presented).toEqual([]);
  });

  it('takes a lost lease after it expires, and not before', async () => {
    const { sessionToken, identityKey } = await openStale();
    await db.execute(sql`
      UPDATE o_auth_browser_session SET renewal_lease_expires_at = now() + interval '2 seconds'
      WHERE identity_key = ${identityKey}
    `);
    const startedAt = Date.now();

    const resolutions = await tenRequests(sessionToken);

    expect(Date.now() - startedAt).toBeGreaterThanOrEqual(1900);
    expect(issuer.presented).toHaveLength(1);
    expect(resolutions.every((resolution) => resolution.kind === 'resolved')).toBe(true);
  });

  it('stores no pair on a session that ends during the grant', async () => {
    const { sessionToken, identityKey } = await openStale();
    issuer.duringGrant = () => services[1].end(sessionToken);

    await expect(services[0].resolve(sessionToken, CLIENT)).resolves.toEqual({
      kind: 'ended',
      endedNow: false,
    });

    expect(issuer.revoked).toEqual(['refresh-0', 'refresh-1']);
    expect((await rowOf(identityKey)).is_revoked).toBe(true);
    await expect(services[1].resolve(sessionToken, CLIENT)).resolves.toEqual({
      kind: 'ended',
      endedNow: false,
    });
  });
});
