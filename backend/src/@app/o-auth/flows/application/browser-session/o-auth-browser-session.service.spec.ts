import {
  OAuthCreateBrowserSessionHandler,
  OAuthCreateBrowserSessionService,
  OAuthDrizzleBrowserSessionRepository,
  OAuthFindBrowserSessionByIdService,
  OAuthFindBrowserSessionService,
  OAuthUpdateBrowserSessionByIdHandler,
  OAuthUpdateBrowserSessionByIdService,
} from '@app/o-auth/browser-session/index.js';
import { Crypt } from '@aurorajs.dev/core-back';
import { ConfigService } from '@nestjs/config';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Test } from '@nestjs/testing';
import { createHash, generateKeyPairSync } from 'node:crypto';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { OAuthBrowserSessionIssuerService } from './o-auth-browser-session-issuer.service.js';
import { OAuthBrowserSessionService } from './o-auth-browser-session.service.js';

type Row = Record<string, any>;

/** The table in memory; every handler and service above it is the real one. */
class InMemoryBrowserSessionRepository {
  readonly rows = new Map<string, Row>();
  /** Everything that reached the persistence layer, as the layer received it. */
  readonly writes: Row[] = [];

  async create(payload: Row): Promise<void> {
    this.writes.push({ ...payload });
    this.rows.set(payload.id, { renewalLeaseExpiresAt: null, ...payload });
  }

  async find({ queryStatement }: { queryStatement: any }): Promise<Row | null> {
    const hash = queryStatement.where.tokenHash.eq;
    const row = [...this.rows.values()].find((candidate) => candidate.tokenHash === hash);
    return row ? { ...row } : null;
  }

  async findById(id: string, { constraint }: { constraint?: any } = {}): Promise<Row | null> {
    const row = this.rows.get(id);
    if (!row || (constraint?.where && row.isRevoked !== constraint.where.isRevoked.eq)) return null;
    return { ...row };
  }

  async updateById(payload: Row, { constraint }: { constraint?: any } = {}): Promise<void> {
    this.writes.push({ ...payload });
    const row = this.rows.get(payload.id)!;
    if (constraint?.where && row.isRevoked !== constraint.where.isRevoked.eq) return;
    Object.assign(row, payload);
  }

  async replaceIdentity(id: string, identityKey: string, values: Row): Promise<Row | null> {
    const row = this.rows.get(id)!;
    if (row.isRevoked || row.identityKey !== identityKey) return null;
    this.writes.push({ id, ...values });
    Object.assign(row, values);
    return { ...row };
  }

  async claimRenewalLease(id: string, leaseMs: number): Promise<Row | null> {
    const row = this.rows.get(id)!;
    const lease = row.renewalLeaseExpiresAt;
    if (row.isRevoked || (lease && new Date(lease).getTime() > Date.now())) return null;
    row.renewalLeaseExpiresAt = new Date(Date.now() + leaseMs).toISOString();
    return { ...row };
  }
}

const NOW = new Date('2026-12-23T10:00:00.000Z');
const CLIENT = { ipAddress: '10.0.0.1', userAgent: 'vitest' };
const ACCOUNT_ID = '6c0f0a43-8f55-4a49-9a0e-3b4b7b4d6a11';
const TOKENS = {
  accountId: ACCOUNT_ID,
  accessToken: 'header.access.one',
  refreshToken: 'refresh-one',
  expiresIn: 300,
};

describe('OAuthBrowserSessionService', () => {
  let keysDir: string;
  let repository: InMemoryBrowserSessionRepository;
  let service: OAuthBrowserSessionService;
  let env: Record<string, string>;
  const issuer = { refresh: vi.fn(), revoke: vi.fn() };

  beforeAll(() => {
    keysDir = mkdtempSync(join(tmpdir(), 'browser-session-keys-'));
  });

  afterAll(() => rmSync(keysDir, { recursive: true, force: true }));

  const writeKeyPair = () => {
    const { publicKey, privateKey } = generateKeyPairSync('rsa', {
      modulusLength: 2048,
      publicKeyEncoding: { type: 'spki', format: 'pem' },
      privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
    });
    writeFileSync(join(keysDir, 'public.pem'), publicKey);
    writeFileSync(join(keysDir, 'private.pem'), privateKey);
  };

  const buildService = async (): Promise<OAuthBrowserSessionService> => {
    const module = await Test.createTestingModule({
      providers: [
        OAuthBrowserSessionService,
        OAuthCreateBrowserSessionHandler,
        OAuthCreateBrowserSessionService,
        OAuthFindBrowserSessionByIdService,
        OAuthFindBrowserSessionService,
        OAuthUpdateBrowserSessionByIdHandler,
        OAuthUpdateBrowserSessionByIdService,
        { provide: OAuthDrizzleBrowserSessionRepository, useValue: repository },
        { provide: OAuthBrowserSessionIssuerService, useValue: issuer },
        { provide: EventEmitter2, useValue: { emit: vi.fn() } },
        {
          provide: ConfigService,
          useValue: { get: (key: string, fallback?: string) => env[key] ?? fallback },
        },
      ],
    }).compile();

    return module.get(OAuthBrowserSessionService);
  };

  const onlyRow = (): Row => [...repository.rows.values()][0];

  beforeEach(async () => {
    vi.useFakeTimers({ toFake: ['Date', 'setTimeout'] });
    vi.setSystemTime(NOW);
    writeKeyPair();
    vi.stubEnv('OAUTH_PUBLIC_KEY_PATH', join(keysDir, 'public.pem'));
    vi.stubEnv('OAUTH_PRIVATE_KEY_PATH', join(keysDir, 'private.pem'));
    env = {};
    issuer.refresh.mockReset();
    issuer.revoke.mockReset();
    repository = new InMemoryBrowserSessionRepository();
    service = await buildService();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
  });

  describe('open', () => {
    it('returns a random identifier of 256 bits and stores only its SHA-256', async () => {
      const first = await service.open(TOKENS);
      const second = await service.open(TOKENS);

      expect(Buffer.from(first.sessionToken, 'base64url')).toHaveLength(32);
      expect(second.sessionToken).not.toBe(first.sessionToken);
      expect(onlyRow().tokenHash).toBe(
        createHash('sha256').update(first.sessionToken).digest('hex'),
      );
      expect(JSON.stringify(repository.writes)).not.toContain(first.sessionToken);
    });

    it('gives each session its own identity key', async () => {
      const first = await service.open(TOKENS);
      const second = await service.open(TOKENS);

      expect(Buffer.from(first.identityKey, 'base64url')).toHaveLength(32);
      expect(second.identityKey).not.toBe(first.identityKey);
    });

    it('lets no clear token reach the persistence layer', async () => {
      await service.open(TOKENS);

      const stored = JSON.stringify(repository.writes);
      expect(stored).not.toContain(TOKENS.accessToken);
      expect(stored).not.toContain(TOKENS.refreshToken);
      expect(Crypt.decryptWithAuroraPrivateKey(onlyRow().accessToken)).toBe(TOKENS.accessToken);
      expect(Crypt.decryptWithAuroraPrivateKey(onlyRow().refreshToken)).toBe(TOKENS.refreshToken);
    });

    it('fixes the expiry at 12 hours by default', async () => {
      const opened = await service.open(TOKENS);

      expect(opened.expiresAt.toISOString()).toBe('2026-12-23T22:00:00.000Z');
      expect(onlyRow().expiresAt).toBe('2026-12-23T22:00:00.000Z');
      expect(onlyRow().accessTokenExpiresAt).toBe('2026-12-23T10:05:00.000Z');
    });

    it('takes the maximum from OAUTH_BROWSER_SESSION_TTL_SECONDS', async () => {
      env.OAUTH_BROWSER_SESSION_TTL_SECONDS = '3600';

      const opened = await service.open(TOKENS);

      expect(opened.expiresAt.toISOString()).toBe('2026-12-23T11:00:00.000Z');
    });
  });

  describe('resolve', () => {
    it('gives the access token, the account and the identity key of a live session', async () => {
      const { sessionToken, identityKey } = await service.open(TOKENS);

      await expect(service.resolve(sessionToken, CLIENT)).resolves.toEqual({
        kind: 'resolved',
        session: {
          accessToken: TOKENS.accessToken,
          accountId: ACCOUNT_ID,
          actorAccountId: null,
          identityKey,
          expiresAt: new Date('2026-12-23T22:00:00.000Z'),
        },
      });
      expect(issuer.refresh).not.toHaveBeenCalled();
    });

    it('refuses an identifier that names no session', async () => {
      await service.open(TOKENS);

      await expect(service.resolve('unknown', CLIENT)).resolves.toEqual({
        kind: 'ended',
        endedNow: false,
      });
    });

    it('never resolves a revoked session', async () => {
      const { sessionToken } = await service.open(TOKENS);
      onlyRow().isRevoked = true;

      await expect(service.resolve(sessionToken, CLIENT)).resolves.toEqual({
        kind: 'ended',
        endedNow: false,
      });
    });

    it('ends an expired session and revokes its refresh token at the issuer', async () => {
      env.OAUTH_BROWSER_SESSION_TTL_SECONDS = '60';
      const { sessionToken } = await service.open(TOKENS);
      vi.setSystemTime(new Date(NOW.getTime() + 60_000));

      await expect(service.resolve(sessionToken, CLIENT)).resolves.toEqual({
        kind: 'ended',
        endedNow: true,
      });
      expect(onlyRow().isRevoked).toBe(true);
      expect(issuer.revoke).toHaveBeenCalledWith(TOKENS.refreshToken);
      expect(issuer.refresh).not.toHaveBeenCalled();
    });

    it('treats a row that cannot be decrypted as an ended session', async () => {
      const { sessionToken } = await service.open(TOKENS);
      writeKeyPair();

      await expect(service.resolve(sessionToken, CLIENT)).resolves.toEqual({
        kind: 'ended',
        endedNow: true,
      });
      expect(onlyRow().isRevoked).toBe(true);
      expect(issuer.revoke).not.toHaveBeenCalled();
    });

    it('keeps the expiry and the identity key through a renewal', async () => {
      const { sessionToken, identityKey } = await service.open(TOKENS);
      issuer.refresh.mockResolvedValue({
        kind: 'granted',
        accessToken: 'header.access.two',
        refreshToken: 'refresh-two',
        expiresIn: 300,
      });
      vi.setSystemTime(new Date(NOW.getTime() + 3_600_000));

      await expect(service.resolve(sessionToken, CLIENT)).resolves.toEqual({
        kind: 'resolved',
        session: {
          accessToken: 'header.access.two',
          accountId: ACCOUNT_ID,
          actorAccountId: null,
          identityKey,
          expiresAt: new Date('2026-12-23T22:00:00.000Z'),
        },
      });
      expect(onlyRow().expiresAt).toBe('2026-12-23T22:00:00.000Z');
      expect(onlyRow().identityKey).toBe(identityKey);
    });
  });

  describe('end', () => {
    it('revokes the session and its refresh token', async () => {
      const { sessionToken } = await service.open(TOKENS);

      await service.end(sessionToken);

      expect(onlyRow().isRevoked).toBe(true);
      expect(issuer.revoke).toHaveBeenCalledWith(TOKENS.refreshToken);
      await expect(service.resolve(sessionToken, CLIENT)).resolves.toEqual({
        kind: 'ended',
        endedNow: false,
      });
    });

    it('does nothing for an identifier that names no live session', async () => {
      const { sessionToken } = await service.open(TOKENS);
      await service.end(sessionToken);
      issuer.revoke.mockClear();

      await service.end(sessionToken);
      await service.end('unknown');

      expect(issuer.revoke).not.toHaveBeenCalled();
    });
  });

  describe('renewal', () => {
    const RENEWED = {
      kind: 'granted',
      accessToken: 'header.access.two',
      refreshToken: 'refresh-two',
      expiresIn: 300,
    } as const;

    const openWithStaleToken = () => service.open({ ...TOKENS, expiresIn: 0 });

    /** Keeps the grant pending until the test settles it. */
    const holdGrant = () => {
      let settle!: (result: unknown) => void;
      issuer.refresh.mockReturnValue(new Promise((resolve) => (settle = resolve)));
      return (result: unknown) => settle(result);
    };

    const accessTokenOf = (resolution: any): string => resolution.session?.accessToken;

    it('uses an access token that is valid for more than 30 seconds', async () => {
      const { sessionToken } = await service.open({ ...TOKENS, expiresIn: 31 });

      const resolution = await service.resolve(sessionToken, CLIENT);

      expect(accessTokenOf(resolution)).toBe(TOKENS.accessToken);
      expect(issuer.refresh).not.toHaveBeenCalled();
    });

    it('renews an access token that expires within 30 seconds', async () => {
      const { sessionToken } = await service.open({ ...TOKENS, expiresIn: 30 });
      issuer.refresh.mockResolvedValue(RENEWED);

      const resolution = await service.resolve(sessionToken, CLIENT);

      expect(accessTokenOf(resolution)).toBe(RENEWED.accessToken);
      expect(issuer.refresh).toHaveBeenCalledWith(TOKENS.refreshToken, CLIENT);
    });

    it('stores the new pair encrypted and clears the lease in the same write', async () => {
      const { sessionToken } = await openWithStaleToken();
      issuer.refresh.mockResolvedValue(RENEWED);

      await service.resolve(sessionToken, CLIENT);

      const stored = repository.writes.at(-1)!;
      expect(stored.renewalLeaseExpiresAt).toBeNull();
      expect(stored.accessTokenExpiresAt).toBe('2026-12-23T10:05:00.000Z');
      expect(JSON.stringify(repository.writes)).not.toContain(RENEWED.accessToken);
      expect(JSON.stringify(repository.writes)).not.toContain(RENEWED.refreshToken);
      expect(Crypt.decryptWithAuroraPrivateKey(stored.refreshToken)).toBe(RENEWED.refreshToken);
    });

    it.each([
      ['one instance', 1],
      ['two instances', 2],
    ])('gives one grant for ten concurrent requests on %s', async (_name, instances) => {
      const { sessionToken } = await openWithStaleToken();
      const services = [service, ...(instances === 2 ? [await buildService()] : [])];
      const settle = holdGrant();

      const requests = Array.from({ length: 10 }, (_, index) =>
        services[index % services.length].resolve(sessionToken, CLIENT),
      );
      await vi.advanceTimersByTimeAsync(500);
      settle(RENEWED);
      await vi.advanceTimersByTimeAsync(100);
      const resolutions = await Promise.all(requests);

      expect(issuer.refresh).toHaveBeenCalledTimes(1);
      expect(resolutions.map(accessTokenOf)).toEqual(Array(10).fill(RENEWED.accessToken));
    });

    it('takes a lost lease only after it expires', async () => {
      const { sessionToken } = await openWithStaleToken();
      onlyRow().renewalLeaseExpiresAt = new Date(NOW.getTime() + 10_000).toISOString();
      issuer.refresh.mockResolvedValue(RENEWED);

      const request = service.resolve(sessionToken, CLIENT);
      await vi.advanceTimersByTimeAsync(9_900);
      expect(issuer.refresh).not.toHaveBeenCalled();
      await vi.advanceTimersByTimeAsync(200);

      expect(accessTokenOf(await request)).toBe(RENEWED.accessToken);
      expect(issuer.refresh).toHaveBeenCalledTimes(1);
    });

    it('does not renew again when the claimed row is already fresh', async () => {
      const { sessionToken } = await openWithStaleToken();
      const claim = repository.claimRenewalLease.bind(repository);
      // Another instance finishes a renewal between the read and the claim.
      repository.claimRenewalLease = async (id, leaseMs) => {
        Object.assign(repository.rows.get(id)!, {
          accessToken: Crypt.encryptWithAuroraPublicKey(RENEWED.accessToken),
          accessTokenExpiresAt: new Date(NOW.getTime() + 300_000).toISOString(),
        });
        return claim(id, leaseMs);
      };

      const resolution = await service.resolve(sessionToken, CLIENT);

      expect(accessTokenOf(resolution)).toBe(RENEWED.accessToken);
      expect(issuer.refresh).not.toHaveBeenCalled();
      expect(onlyRow().renewalLeaseExpiresAt).toBeNull();
    });

    it('ends the session when the issuer refuses the refresh token', async () => {
      const { sessionToken } = await openWithStaleToken();
      issuer.refresh.mockResolvedValue({ kind: 'refused' });

      await expect(service.resolve(sessionToken, CLIENT)).resolves.toEqual({
        kind: 'ended',
        endedNow: true,
      });
      expect(onlyRow().isRevoked).toBe(true);
      expect(onlyRow().renewalLeaseExpiresAt).toBeNull();
    });

    it('keeps the session when the issuer is not available, and renews later', async () => {
      const { sessionToken } = await openWithStaleToken();
      issuer.refresh.mockResolvedValueOnce({ kind: 'unavailable' }).mockResolvedValue(RENEWED);

      await expect(service.resolve(sessionToken, CLIENT)).resolves.toEqual({
        kind: 'unavailable',
      });
      expect(onlyRow().isRevoked).toBe(false);
      expect(onlyRow().renewalLeaseExpiresAt).toBeNull();

      expect(accessTokenOf(await service.resolve(sessionToken, CLIENT))).toBe(RENEWED.accessToken);
    });

    it('gives the waiting requests the failure of the one grant', async () => {
      const { sessionToken } = await openWithStaleToken();
      const settle = holdGrant();

      const requests = Array.from({ length: 10 }, () => service.resolve(sessionToken, CLIENT));
      await vi.advanceTimersByTimeAsync(300);
      settle({ kind: 'unavailable' });
      await vi.advanceTimersByTimeAsync(100);

      expect(await Promise.all(requests)).toEqual(Array(10).fill({ kind: 'unavailable' }));
      expect(issuer.refresh).toHaveBeenCalledTimes(1);
    });

    it('ends the waiting requests when the issuer refuses the grant', async () => {
      const { sessionToken } = await openWithStaleToken();
      const settle = holdGrant();

      const requests = [1, 2].map(() => service.resolve(sessionToken, CLIENT));
      await vi.advanceTimersByTimeAsync(300);
      settle({ kind: 'refused' });
      await vi.advanceTimersByTimeAsync(100);

      // Only the request that ran the grant ended the session.
      expect(await Promise.all(requests)).toEqual([
        { kind: 'ended', endedNow: true },
        { kind: 'ended', endedNow: false },
      ]);
      expect(issuer.refresh).toHaveBeenCalledTimes(1);
    });

    it('stores nothing and revokes the new pair when the session ends during the grant', async () => {
      const { sessionToken } = await openWithStaleToken();
      const settle = holdGrant();

      const request = service.resolve(sessionToken, CLIENT);
      await vi.advanceTimersByTimeAsync(0);
      await service.end(sessionToken);
      settle(RENEWED);

      await expect(request).resolves.toEqual({ kind: 'ended', endedNow: false });
      expect(issuer.revoke).toHaveBeenCalledWith(RENEWED.refreshToken);
      expect(Crypt.decryptWithAuroraPrivateKey(onlyRow().refreshToken)).toBe(TOKENS.refreshToken);
    });

    it('does not count as its own end a refusal that a sign-out caused', async () => {
      const { sessionToken } = await openWithStaleToken();
      const settle = holdGrant();

      const request = service.resolve(sessionToken, CLIENT);
      await vi.advanceTimersByTimeAsync(0);
      await service.end(sessionToken);
      settle({ kind: 'refused' });

      await expect(request).resolves.toEqual({ kind: 'ended', endedNow: false });
    });

    it('ends a session whose stale tokens cannot be decrypted', async () => {
      const { sessionToken } = await openWithStaleToken();
      writeKeyPair();

      await expect(service.resolve(sessionToken, CLIENT)).resolves.toEqual({
        kind: 'ended',
        endedNow: true,
      });
      expect(onlyRow().isRevoked).toBe(true);
      expect(issuer.refresh).not.toHaveBeenCalled();
    });
  });

  describe('impersonation', () => {
    const TARGET_ID = '9f2b6c1e-1d34-4a6b-8b7e-2f9a5c0d7e11';
    const IMPERSONATION = {
      accountId: TARGET_ID,
      accessToken: 'header.impersonation.one',
      expiresIn: 900,
    };

    const openImpersonating = async () => {
      const opened = await service.open(TOKENS);
      const started = await service.startImpersonation(
        opened.sessionToken,
        opened.identityKey,
        IMPERSONATION,
      );
      return { ...opened, operatorKey: opened.identityKey, identityKey: started!.identityKey };
    };

    const expireImpersonation = () => vi.setSystemTime(new Date(NOW.getTime() + 900_000));

    const operatorSession = (identityKey: string) => ({
      kind: 'resolved',
      session: {
        accessToken: TOKENS.accessToken,
        accountId: ACCOUNT_ID,
        actorAccountId: null,
        identityKey,
        expiresAt: new Date('2026-12-23T22:00:00.000Z'),
      },
    });

    beforeEach(() => {
      // The operator token of these tests outlives the impersonation, so no renewal interferes.
      issuer.refresh.mockResolvedValue({ kind: 'unavailable' });
    });

    const openLong = () => service.open({ ...TOKENS, expiresIn: 3600 });

    it('acts as the target under a new identity key and keeps the operator tokens', async () => {
      const opened = await openLong();

      const started = await service.startImpersonation(
        opened.sessionToken,
        opened.identityKey,
        IMPERSONATION,
      );

      expect(started).toEqual({
        accountId: TARGET_ID,
        actorAccountId: ACCOUNT_ID,
        identityKey: expect.any(String),
        expiresAt: opened.expiresAt,
      });
      expect(started!.identityKey).not.toBe(opened.identityKey);
      expect(onlyRow().impersonationExpiresAt).toBe('2026-12-23T10:15:00.000Z');
      expect(JSON.stringify(repository.writes)).not.toContain(IMPERSONATION.accessToken);
      expect(Crypt.decryptWithAuroraPrivateKey(onlyRow().accessToken)).toBe(TOKENS.accessToken);
      await expect(service.resolve(opened.sessionToken, CLIENT)).resolves.toEqual({
        kind: 'resolved',
        session: {
          accessToken: IMPERSONATION.accessToken,
          accountId: TARGET_ID,
          actorAccountId: ACCOUNT_ID,
          identityKey: started!.identityKey,
          expiresAt: opened.expiresAt,
        },
      });
    });

    it('starts nothing for a session that is no longer under the identity of the request', async () => {
      const opened = await openLong();

      await expect(
        service.startImpersonation(opened.sessionToken, 'another-key', IMPERSONATION),
      ).resolves.toBeNull();

      expect(onlyRow().impersonationAccessToken ?? null).toBeNull();
      expect(onlyRow().identityKey).toBe(opened.identityKey);
    });

    it('does not renew the operator token while the impersonation is live', async () => {
      const { sessionToken } = await openImpersonating();
      vi.setSystemTime(new Date(NOW.getTime() + 600_000));

      await service.resolve(sessionToken, CLIENT);

      expect(issuer.refresh).not.toHaveBeenCalled();
    });

    it('returns to the operator under a third key when the impersonation expires', async () => {
      env.OAUTH_BROWSER_SESSION_TTL_SECONDS = '43200';
      const opened = await openLong();
      const started = await service.startImpersonation(
        opened.sessionToken,
        opened.identityKey,
        IMPERSONATION,
      );
      expireImpersonation();

      const resolution = await service.resolve(opened.sessionToken, CLIENT);

      const key = onlyRow().identityKey;
      expect([opened.identityKey, started!.identityKey]).not.toContain(key);
      expect(resolution).toEqual(operatorSession(key));
      expect(onlyRow().impersonatedAccountId).toBeNull();
      expect(onlyRow().impersonationAccessToken).toBeNull();
      expect(onlyRow().impersonationExpiresAt).toBeNull();
    });

    it('restores once for five concurrent requests after the expiry', async () => {
      const opened = await openLong();
      await service.startImpersonation(opened.sessionToken, opened.identityKey, IMPERSONATION);
      expireImpersonation();
      repository.writes.length = 0;

      const resolutions = await Promise.all(
        Array.from({ length: 5 }, () => service.resolve(opened.sessionToken, CLIENT)),
      );

      expect(repository.writes.filter((write) => write.identityKey)).toHaveLength(1);
      expect(resolutions).toEqual(Array(5).fill(operatorSession(onlyRow().identityKey)));
    });

    it('returns to the operator when the impersonation token was refused', async () => {
      const opened = await openLong();
      await service.startImpersonation(opened.sessionToken, opened.identityKey, IMPERSONATION);

      const resolution = await service.resolve(
        opened.sessionToken,
        CLIENT,
        IMPERSONATION.accessToken,
      );

      expect(resolution).toEqual(operatorSession(onlyRow().identityKey));
      expect(onlyRow().impersonationAccessToken).toBeNull();
    });

    it('keeps the impersonation when the refused token is not the current one', async () => {
      const { sessionToken, identityKey } = await openImpersonating();

      const resolution = await service.resolve(sessionToken, CLIENT, 'header.older.token');

      expect(resolution).toMatchObject({ session: { accountId: TARGET_ID, identityKey } });
    });

    it('ends an impersonation: operator identity, a new key and one revocation', async () => {
      const { sessionToken, operatorKey, identityKey, expiresAt } = await openImpersonating();

      const stopped = await service.endImpersonation(sessionToken, identityKey);

      expect(stopped).toEqual({
        accountId: ACCOUNT_ID,
        actorAccountId: null,
        identityKey: onlyRow().identityKey,
        expiresAt,
      });
      expect([operatorKey, identityKey]).not.toContain(stopped!.identityKey);
      expect(onlyRow().impersonationAccessToken).toBeNull();
      expect(issuer.revoke.mock.calls).toEqual([[IMPERSONATION.accessToken, 'access_token']]);
    });

    it('changes nothing and revokes nothing when there is no impersonation to end', async () => {
      const opened = await openLong();
      repository.writes.length = 0;

      await expect(
        service.endImpersonation(opened.sessionToken, opened.identityKey),
      ).resolves.toEqual({
        accountId: ACCOUNT_ID,
        actorAccountId: null,
        identityKey: opened.identityKey,
        expiresAt: opened.expiresAt,
      });

      expect(repository.writes).toEqual([]);
      expect(issuer.revoke).not.toHaveBeenCalled();
    });

    it('ends nothing for a session under another identity', async () => {
      const { sessionToken, operatorKey } = await openImpersonating();

      await expect(service.endImpersonation(sessionToken, operatorKey)).resolves.toBeNull();

      expect(onlyRow().impersonationAccessToken).not.toBeNull();
      expect(issuer.revoke).not.toHaveBeenCalled();
    });

    it('revokes both credentials when the session ends during an impersonation', async () => {
      const { sessionToken } = await openImpersonating();

      await service.end(sessionToken);

      expect(issuer.revoke.mock.calls).toEqual([
        [IMPERSONATION.accessToken, 'access_token'],
        [TOKENS.refreshToken],
      ]);
    });
  });
});
