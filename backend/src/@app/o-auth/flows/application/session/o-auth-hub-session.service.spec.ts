// Sub-barrel import, not the '@aurora/modules' root barrel: the root barrel evaluates
// AuthenticationModule, which HR-MODGRAPH-001 requires stay a leaf. `domain/ports` is
// contracts-only (interfaces + Symbol tokens, zero side-effects).
import {
  OAuthCreateSessionService,
  OAuthDrizzleSessionRepository,
  OAuthFindSessionByIdService,
} from '@app/o-auth/session/index.js';
import {
  ACCESS_TOKEN_STATE_READER,
  ACCOUNT_LOADER,
  HUB_SESSION_MANAGER,
} from '@aurora/modules/authentication/domain/ports/index.js';
import { AccessTokenLivenessService } from '@aurora/modules/authentication/infrastructure/strategies/index.js';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { ConfigService } from '@nestjs/config';
import { Test, TestingModule } from '@nestjs/testing';
import type { Response } from 'express';
import type { Mock } from 'vitest';
import { OAuthHubSessionService } from './o-auth-hub-session.service.js';

const STUB_ACCOUNT_ID = 'account-uuid-1234';
const STUB_SESSION_ID = 'session-uuid-5678';
const STUB_TOKEN = 'eyJhbGciOiJSUzI1NiJ9.stub';
const EXPIRES_AT = new Date('2030-01-01T08:00:00.000Z');

describe('OAuthHubSessionService', () => {
  let service: OAuthHubSessionService;
  let hubSessionManager: {
    signHubSession: Mock;
    verifyHubSession: Mock;
    verifyAccessToken: Mock;
  };

  let createSession: { main: Mock };
  let findSessionById: { main: Mock };
  let sessionRepo: { update: Mock };
  let accessTokenState: { findById: Mock };
  let accountLoader: { loadById: Mock };

  /** Providers every testing module of this suite needs besides the config. */
  const collaborators = () => [
    { provide: HUB_SESSION_MANAGER, useValue: hubSessionManager },
    { provide: OAuthCreateSessionService, useValue: createSession },
    { provide: OAuthFindSessionByIdService, useValue: findSessionById },
    { provide: OAuthDrizzleSessionRepository, useValue: sessionRepo },
    // The REAL liveness service over faked ports: the rule under test lives in it, so a mock of
    // the service itself would assert nothing.
    AccessTokenLivenessService,
    { provide: ACCESS_TOKEN_STATE_READER, useValue: accessTokenState },
    { provide: ACCOUNT_LOADER, useValue: accountLoader },
    { provide: CACHE_MANAGER, useValue: { get: vi.fn(), set: vi.fn() } },
  ];

  const buildModule = async (): Promise<void> => {
    createSession = { main: vi.fn().mockResolvedValue(undefined) };
    findSessionById = { main: vi.fn() };
    sessionRepo = { update: vi.fn().mockResolvedValue(undefined) };
    accessTokenState = { findById: vi.fn() };
    accountLoader = { loadById: vi.fn() };

    hubSessionManager = {
      signHubSession: vi.fn().mockReturnValue(STUB_TOKEN),
      verifyHubSession: vi
        .fn()
        .mockReturnValue({ sessionId: STUB_SESSION_ID, accountId: STUB_ACCOUNT_ID }),
      verifyAccessToken: vi
        .fn()
        .mockReturnValue({ jti: STUB_SESSION_ID, accountId: STUB_ACCOUNT_ID, actorId: null }),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        OAuthHubSessionService,
        ...collaborators(),
        {
          provide: ConfigService,
          useValue: {
            get: vi.fn((key: string, defaultValue?: unknown) => {
              const map: Record<string, unknown> = {
                OAUTH_SESSION_COOKIE_TTL: '28800',
                OAUTH_SESSION_COOKIE_SECURE: 'false',
                OAUTH_SESSION_COOKIE_DOMAIN: undefined,
                OAUTH_SESSION_COOKIE_SAME_SITE: 'lax',
              };
              return map[key] ?? defaultValue;
            }),
          },
        },
      ],
    }).compile();

    service = module.get(OAuthHubSessionService);
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    await buildModule();
  });

  describe('signHubSession', () => {
    it('delegates to hubSessionManager.signHubSession and returns the token', () => {
      const expiresAt = new Date(Date.now() + 60_000);

      const token = service.signHubSession(STUB_SESSION_ID, STUB_ACCOUNT_ID, expiresAt);

      expect(hubSessionManager.signHubSession).toHaveBeenCalledWith(
        STUB_SESSION_ID,
        STUB_ACCOUNT_ID,
        expiresAt,
      );
      expect(token).toBe(STUB_TOKEN);
    });
  });

  describe('verifyHubSession', () => {
    it('returns session and account ids when the hub session manager returns a non-null value', () => {
      const verified = service.verifyHubSession(STUB_TOKEN);

      expect(verified).toEqual({ sessionId: STUB_SESSION_ID, accountId: STUB_ACCOUNT_ID });
      expect(hubSessionManager.verifyHubSession).toHaveBeenCalledWith(STUB_TOKEN);
    });

    it('returns null when the hub session manager returns null (invalid/expired token)', () => {
      hubSessionManager.verifyHubSession.mockReturnValueOnce(null);

      const verified = service.verifyHubSession(STUB_TOKEN);

      expect(verified).toBeNull();
    });
  });

  describe('createSessionCookie', () => {
    it('sets a hub_session cookie with httpOnly, secure, sameSite=lax, and the expiry of the session row', () => {
      const mockCookieFn = vi.fn();
      const mockRes = { cookie: mockCookieFn } as unknown as Response;

      service.createSessionCookie(mockRes, STUB_SESSION_ID, STUB_ACCOUNT_ID, EXPIRES_AT);

      // The JWT `exp` is signed from the SAME instant as the cookie and the row: one lifetime.
      expect(hubSessionManager.signHubSession).toHaveBeenCalledTimes(1);
      expect(hubSessionManager.signHubSession).toHaveBeenCalledWith(
        STUB_SESSION_ID,
        STUB_ACCOUNT_ID,
        EXPIRES_AT,
      );
      expect(mockCookieFn).toHaveBeenCalledWith(
        'hub_session',
        STUB_TOKEN,
        expect.objectContaining({
          httpOnly: true,
          // secure must be present so a regression that drops it is caught.
          // With OAUTH_SESSION_COOKIE_SECURE=false and sameSite=lax, secure should be false.
          secure: false,
          sameSite: 'lax',
          expires: EXPIRES_AT,
          path: '/',
        }),
      );
    });

    it('forces secure=true when sameSite=none, regardless of OAUTH_SESSION_COOKIE_SECURE', async () => {
      // Browsers drop SameSite=None cookies without Secure. The service must force secure=true
      // even if the env var is set to 'false'.
      const module = await Test.createTestingModule({
        providers: [
          OAuthHubSessionService,
          ...collaborators(),
          {
            provide: ConfigService,
            useValue: {
              get: vi.fn((key: string, defaultValue?: unknown) => {
                const map: Record<string, unknown> = {
                  OAUTH_SESSION_COOKIE_TTL: '28800',
                  OAUTH_SESSION_COOKIE_SECURE: 'false', // explicitly false
                  OAUTH_SESSION_COOKIE_DOMAIN: undefined,
                  OAUTH_SESSION_COOKIE_SAME_SITE: 'none', // triggers the force
                };
                return map[key] ?? defaultValue;
              }),
            },
          },
        ],
      }).compile();

      const noneService = module.get(OAuthHubSessionService);
      const mockCookieFn = vi.fn();
      const mockRes = { cookie: mockCookieFn } as unknown as Response;

      noneService.createSessionCookie(mockRes, STUB_SESSION_ID, STUB_ACCOUNT_ID, EXPIRES_AT);

      expect(mockCookieFn).toHaveBeenCalledWith(
        'hub_session',
        STUB_TOKEN,
        expect.objectContaining({
          sameSite: 'none',
          secure: true, // must be forced true despite OAUTH_SESSION_COOKIE_SECURE=false
        }),
      );
    });
  });

  describe('TTL NaN guard', () => {
    it('falls back to the 28800-second default when OAUTH_SESSION_COOKIE_TTL is non-numeric', async () => {
      // A misconfigured env var like OAUTH_SESSION_COOKIE_TTL='abc' makes Number('abc') return NaN
      // → an invalid expiry for the row, the cookie and the JWT. The guard must fall back to
      // DEFAULT_TTL_SECONDS (28800).
      const module: TestingModule = await Test.createTestingModule({
        providers: [
          OAuthHubSessionService,
          ...collaborators(),
          {
            provide: ConfigService,
            useValue: {
              get: vi.fn((key: string, defaultValue?: unknown) => {
                const map: Record<string, unknown> = {
                  OAUTH_SESSION_COOKIE_TTL: 'not-a-number',
                  OAUTH_SESSION_COOKIE_SECURE: 'false',
                  OAUTH_SESSION_COOKIE_DOMAIN: undefined,
                  OAUTH_SESSION_COOKIE_SAME_SITE: 'lax',
                };
                return map[key] ?? defaultValue;
              }),
            },
          },
        ],
      }).compile();

      const nanGuardService = module.get(OAuthHubSessionService);
      const before = Date.now();

      const { expiresAt } = await nanGuardService.createSession(STUB_ACCOUNT_ID);

      expect(expiresAt.getTime()).toBeGreaterThanOrEqual(before + 28800 * 1000);
      expect(expiresAt.getTime()).toBeLessThanOrEqual(Date.now() + 28800 * 1000);
    });
  });

  describe('session establishment — verifyAccessToken', () => {
    it('returns null when the access token is invalid', async () => {
      hubSessionManager.verifyAccessToken.mockReturnValueOnce(null);

      const result = service.verifyAccessToken('bad-token');
      expect(result).toBeNull();
    });

    it('returns jti, accountId and actorId when the access token is valid', async () => {
      const verified = { jti: STUB_SESSION_ID, accountId: STUB_ACCOUNT_ID, actorId: null };
      hubSessionManager.verifyAccessToken.mockReturnValueOnce(verified);

      const result = service.verifyAccessToken(STUB_TOKEN);
      expect(result).toEqual(verified);
    });
  });
  describe('isAccessTokenLive', () => {
    const FUTURE = (): string => new Date(Date.now() + 60_000).toISOString();
    const PAST = (): string => new Date(Date.now() - 60_000).toISOString();
    const row = (overrides: Record<string, unknown> = {}) => ({
      id: 'token-1',
      accountId: STUB_ACCOUNT_ID,
      isRevoked: false,
      expiresAt: FUTURE(),
      ...overrides,
    });

    beforeEach(() => {
      accessTokenState.findById.mockResolvedValue(row());
      accountLoader.loadById.mockResolvedValue({ id: STUB_ACCOUNT_ID, isActive: true });
    });

    it('is true for a live row of an active account', async () => {
      await expect(service.isAccessTokenLive('token-1', STUB_ACCOUNT_ID)).resolves.toBe(true);
      expect(accessTokenState.findById).toHaveBeenCalledWith('token-1');
    });

    it('is false for a live token whose account is INACTIVE (it must not mint a session)', async () => {
      accountLoader.loadById.mockResolvedValue({ id: STUB_ACCOUNT_ID, isActive: false });

      await expect(service.isAccessTokenLive('token-1', STUB_ACCOUNT_ID)).resolves.toBe(false);
    });

    it.each([
      ['missing', null],
      ['revoked', row({ isRevoked: true })],
      ['expired', row({ expiresAt: PAST() })],
      ['bound to another account', row({ accountId: 'someone-else' })],
    ])('is false when the row is %s', async (_label, stored) => {
      accessTokenState.findById.mockResolvedValue(stored);

      await expect(service.isAccessTokenLive('token-1', STUB_ACCOUNT_ID)).resolves.toBe(false);
    });
  });

  describe('createSession', () => {
    it('inserts a live row with the TTL of the cookie and returns its id and expiry', async () => {
      const before = Date.now();

      const { sessionId, expiresAt } = await service.createSession(STUB_ACCOUNT_ID);

      expect(createSession.main).toHaveBeenCalledTimes(1);
      const inserted = createSession.main.mock.calls[0][0];
      expect(inserted).toMatchObject({
        id: sessionId,
        accountId: STUB_ACCOUNT_ID,
        isRevoked: false,
      });
      expect(sessionId).toMatch(/^[0-9a-f-]{36}$/);
      expect(expiresAt.getTime()).toBeGreaterThanOrEqual(before + 28800 * 1000);
      expect(expiresAt.getTime()).toBeLessThanOrEqual(Date.now() + 28800 * 1000);
    });

    it('returns exactly the instant it stored in the row: the cookie and its JWT reuse it', async () => {
      const { expiresAt } = await service.createSession(STUB_ACCOUNT_ID);

      expect(createSession.main.mock.calls[0][0].expiresAt).toBe(expiresAt.toISOString());
    });
  });

  describe('findLiveSession', () => {
    const FUTURE = (): string => new Date(Date.now() + 60_000).toISOString();

    it('returns the session when the cookie is valid and its row is live', async () => {
      findSessionById.main.mockResolvedValue({
        id: STUB_SESSION_ID,
        accountId: STUB_ACCOUNT_ID,
        isRevoked: false,
        expiresAt: FUTURE(),
      });

      await expect(service.findLiveSession(STUB_TOKEN)).resolves.toEqual({
        sessionId: STUB_SESSION_ID,
        accountId: STUB_ACCOUNT_ID,
      });
      expect(findSessionById.main).toHaveBeenCalledWith(STUB_SESSION_ID);
    });

    it('returns null without reading the row when the cookie fails verification', async () => {
      hubSessionManager.verifyHubSession.mockReturnValueOnce(null);

      await expect(service.findLiveSession('an-access-jwt')).resolves.toBeNull();
      expect(findSessionById.main).not.toHaveBeenCalled();
    });

    it.each([
      ['missing', null],
      [
        'revoked',
        {
          accountId: STUB_ACCOUNT_ID,
          isRevoked: true,
          expiresAt: new Date(Date.now() + 60_000).toISOString(),
        },
      ],
      [
        'expired',
        {
          accountId: STUB_ACCOUNT_ID,
          isRevoked: false,
          expiresAt: new Date(Date.now() - 60_000).toISOString(),
        },
      ],
      [
        'of another account',
        {
          accountId: 'someone-else',
          isRevoked: false,
          expiresAt: new Date(Date.now() + 60_000).toISOString(),
        },
      ],
    ])('returns null when the row is %s', async (_label, stored) => {
      findSessionById.main.mockResolvedValue(stored);

      await expect(service.findLiveSession(STUB_TOKEN)).resolves.toBeNull();
    });
  });

  describe('revokeSessionByCookie', () => {
    it('sets is_revoked on the row named by the cookie jti', async () => {
      await service.revokeSessionByCookie(STUB_TOKEN);

      expect(sessionRepo.update).toHaveBeenCalledWith(
        { isRevoked: true },
        { queryStatement: { where: { id: { eq: STUB_SESSION_ID } } } },
      );
    });

    it('does nothing when the cookie fails verification', async () => {
      hubSessionManager.verifyHubSession.mockReturnValueOnce(null);

      await expect(service.revokeSessionByCookie('garbage')).resolves.toBeUndefined();
      expect(sessionRepo.update).not.toHaveBeenCalled();
    });
  });
});
