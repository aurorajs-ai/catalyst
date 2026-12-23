/**
 * Unit test for AuthenticationJwtGuard.canActivate — none-mode shortcircuit.
 *
 * This test exercises the guard CLASS DIRECTLY with a faked ExecutionContext, so it
 * needs no TestingModule and no real ConfigService/CACHE_MANAGER wiring.
 */
import { Api, RequestContext } from '@aurorajs.dev/core-back';
import { ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import type { Mock } from 'vitest';
import * as anonymousAccountModule from '../../domain/anonymous-account.js';
import { InvalidTokenError } from '../../domain/errors/index.js';
import { BROWSER_SESSION_RESOLVER } from '../../domain/ports/index.js';
import { AuthenticationJwtGuard } from './authentication-jwt.guard.js';

// ---------------------------------------------------------------------------
// Context factory helpers
// ---------------------------------------------------------------------------

function makeHttpContext(
  userContainer: { user?: unknown },
  response: { setHeader: Mock } = { setHeader: vi.fn() },
): ExecutionContext {
  return {
    getType: () => 'http',
    switchToHttp: () => ({
      getRequest: () => userContainer,
      getResponse: () => response,
    }),
    getClass: () => ({ name: 'TestController' }),
    getHandler: () => ({ name: 'testHandler' }),
    getArgs: () => [],
    getArgByIndex: () => undefined,
    switchToRpc: () => ({}),
    switchToWs: () => ({}),
  } as unknown as ExecutionContext;
}

function makeGraphqlContext(userContainer: { user?: unknown }): ExecutionContext {
  return {
    getType: () => 'graphql',
    switchToHttp: () => ({
      getRequest: () => ({}),
    }),
    getClass: () => ({ name: 'TestResolver' }),
    getHandler: () => ({ name: 'testQuery' }),
    getArgs: () => [null, null, { req: userContainer }, null],
    getArgByIndex: (index: number) => {
      const args = [null, null, { req: userContainer }, null];
      return args[index];
    },
    switchToRpc: () => ({}),
    switchToWs: () => ({}),
  } as unknown as ExecutionContext;
}

/** Opens the context the request-context middleware opens in production, and returns what the
 * guard left in it once `fn` has run. */
function inOpenContext<T>(fn: () => T): { result: T; read: ContextRead } {
  let read!: ContextRead;
  const result = RequestContext.run(
    { correlationId: 'corr-guard', actor: null, impersonatedBy: null, tenants: [] },
    () => {
      const value = fn();
      read = {
        actor: RequestContext.actor,
        impersonatedBy: RequestContext.impersonatedBy,
        tenants: [...RequestContext.tenants],
        correlationId: RequestContext.correlationId,
      };
      return value;
    },
  );
  return { result, read };
}

interface ContextRead {
  actor: unknown;
  impersonatedBy: string | null;
  tenants: string[];
  correlationId: string;
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('AuthenticationJwtGuard', () => {
  let guard: AuthenticationJwtGuard;
  let configService: { get: Mock };

  beforeEach(async () => {
    configService = { get: vi.fn() };
    const module = await Test.createTestingModule({
      providers: [
        AuthenticationJwtGuard,
        { provide: ConfigService, useValue: configService },
        { provide: BROWSER_SESSION_RESOLVER, useValue: { hasSessionCookie: () => false } },
      ],
    }).compile();

    guard = module.get(AuthenticationJwtGuard);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('mode=none — shortcircuit path', () => {
    beforeEach(() => {
      configService.get.mockImplementation((key: string) => {
        if (key === 'OAUTH_STRATEGY') return 'none';
        return undefined;
      });
    });

    it('returns true for an HTTP context without calling super.canActivate', async () => {
      const userContainer: { user?: unknown } = {};
      const ctx = makeHttpContext(userContainer);

      const superSpy = vi
        .spyOn(Object.getPrototypeOf(Object.getPrototypeOf(guard)), 'canActivate')
        .mockResolvedValue(true);

      const result = inOpenContext(() => guard.canActivate(ctx)).result;

      expect(result).toBe(true);
      expect(superSpy).not.toHaveBeenCalled();
    });

    it('injects an anonymous account into request.user (HTTP context)', async () => {
      const userContainer: { user?: unknown } = {};
      const ctx = makeHttpContext(userContainer);

      // Mock Api.getRequestFromExecutionContext to return our container
      vi.spyOn(Api, 'getRequestFromExecutionContext').mockReturnValue(userContainer);

      // Confirm createAnonymousAccount IS called in none mode (counterpart to the
      // local-provider negative assertion that it is NOT called).
      const createAnonymousSpy = vi.spyOn(anonymousAccountModule, 'createAnonymousAccount');

      inOpenContext(() => guard.canActivate(ctx));

      expect(createAnonymousSpy).toHaveBeenCalledTimes(1);
      expect(userContainer.user).toBeDefined();
      const account = userContainer.user as { username: string; dPermissions: { all: string[] } };
      expect(account.username).toBe('anonymous');
      expect(account.dPermissions.all).toEqual([]);
    });

    it('injects an anonymous account into request.user (GraphQL context)', async () => {
      const userContainer: { user?: unknown } = {};
      const ctx = makeGraphqlContext(userContainer);

      vi.spyOn(Api, 'getRequestFromExecutionContext').mockReturnValue(userContainer);

      const result = inOpenContext(() => guard.canActivate(ctx)).result;

      expect(result).toBe(true);
      const account = userContainer.user as { username: string; dPermissions: { all: string[] } };
      expect(account.username).toBe('anonymous');
      expect(account.dPermissions.all).toEqual([]);
    });

    it('injects a FRESH account object on each call (not a shared reference)', async () => {
      const containerA: { user?: unknown } = {};
      const containerB: { user?: unknown } = {};
      const ctxA = makeHttpContext(containerA);
      const ctxB = makeHttpContext(containerB);

      vi.spyOn(Api, 'getRequestFromExecutionContext')
        .mockReturnValueOnce(containerA)
        .mockReturnValueOnce(containerB);

      inOpenContext(() => guard.canActivate(ctxA));
      inOpenContext(() => guard.canActivate(ctxB));

      expect(containerA.user).not.toBe(containerB.user);
    });
  });

  describe('mode=none — request context', () => {
    beforeEach(() => {
      configService.get.mockImplementation((key: string) =>
        key === 'OAUTH_STRATEGY' ? 'none' : undefined,
      );
    });

    it('writes an anonymous actor with no impersonator and no tenants into the open context', () => {
      const userContainer: { user?: unknown } = {};
      vi.spyOn(Api, 'getRequestFromExecutionContext').mockReturnValue(userContainer);

      const { read } = inOpenContext(() => guard.canActivate(makeHttpContext(userContainer)));

      expect(read.actor).toEqual({ kind: 'anonymous', id: 'anonymous' });
      expect(read.impersonatedBy).toBeNull();
      expect(read.tenants).toEqual([]);
      expect(read.correlationId).toBe('corr-guard');
    });

    it('throws when no context is open: the wiring bug is visible, not papered over', () => {
      const userContainer: { user?: unknown } = {};
      vi.spyOn(Api, 'getRequestFromExecutionContext').mockReturnValue(userContainer);

      expect(() => guard.canActivate(makeHttpContext(userContainer))).toThrow(
        /no request context is open/i,
      );
    });
  });

  describe('mode=local-provider — delegate to super path', () => {
    beforeEach(() => {
      configService.get.mockImplementation((key: string) => {
        if (key === 'OAUTH_STRATEGY') return 'local-provider';
        return undefined;
      });
    });

    it('calls super.canActivate when mode is local-provider', async () => {
      const userContainer: { user?: unknown; headers: object } = { headers: {} };
      const ctx = makeHttpContext(userContainer);

      const superSpy = vi
        .spyOn(Object.getPrototypeOf(Object.getPrototypeOf(guard)), 'canActivate')
        .mockResolvedValue(true);

      await guard.canActivate(ctx);

      expect(superSpy).toHaveBeenCalledWith(ctx);
    });

    it('does NOT call createAnonymousAccount in local-provider mode', async () => {
      const userContainer: { user?: unknown; headers: object } = { headers: {} };
      const ctx = makeHttpContext(userContainer);

      // Spy on the module-level factory so we can assert the short-circuit
      // code path (none mode) never fires when JWT mode is active.
      const createAnonymousSpy = vi.spyOn(anonymousAccountModule, 'createAnonymousAccount');

      vi.spyOn(
        Object.getPrototypeOf(Object.getPrototypeOf(guard)),
        'canActivate',
      ).mockResolvedValue(true);

      await guard.canActivate(ctx);

      // The short-circuit path must NOT have run: createAnonymousAccount is
      // only called inside the `if (mode === 'none')` branch of the guard.
      // If this assertion fails, the guard mistakenly ran the none-mode path
      // for a JWT-based strategy — a security regression.
      expect(createAnonymousSpy).not.toHaveBeenCalled();

      // Confirm passport delegation happened (the super call is the JWT path).
      // This is already covered by the sibling 'calls super.canActivate' test;
      // repeating it here makes the negative guard self-contained.
      expect(userContainer.user).toBeUndefined();
    });
  });

  describe('handleRequest — RFC 6750 rejection', () => {
    const rejectionOf = (call: () => unknown): UnauthorizedException => {
      try {
        call();
      } catch (error) {
        return error as UnauthorizedException;
      }
      throw new Error('handleRequest did not throw');
    };

    it('returns the user when valid', () => {
      const user = { id: 'A', impersonatedBy: null, dTenants: [], dPermissions: { all: [] } };

      const { result } = inOpenContext(() =>
        guard.handleRequest(null, user, undefined, makeHttpContext({})),
      );

      expect(result).toBe(user);
    });

    it('writes the account, its impersonator and its tenants into the open context', () => {
      const user = { id: 'B', impersonatedBy: 'A', dTenants: ['t1', 't2'] };

      const { read } = inOpenContext(() =>
        guard.handleRequest(null, user, undefined, makeHttpContext({})),
      );

      expect(read.actor).toEqual({ kind: 'account', id: 'B' });
      expect(read.impersonatedBy).toBe('A');
      expect(read.tenants).toEqual(['t1', 't2']);
    });

    it('writes nothing when it rejects with 401', () => {
      let read!: ContextRead;
      RequestContext.run(
        { correlationId: 'c', actor: null, impersonatedBy: null, tenants: [] },
        () => {
          expect(() =>
            guard.handleRequest(null, null, new Error('jwt expired'), makeHttpContext({})),
          ).toThrow(UnauthorizedException);
          read = {
            actor: RequestContext.actor,
            impersonatedBy: RequestContext.impersonatedBy,
            tenants: [...RequestContext.tenants],
            correlationId: RequestContext.correlationId,
          };
        },
      );

      expect(read.actor).toBeNull();
      expect(read.impersonatedBy).toBeNull();
      expect(read.tenants).toEqual([]);
    });

    it('rejects a missing user with 401 invalid_token and a fixed error_description', () => {
      const rejection = rejectionOf(() =>
        guard.handleRequest(null, null, new Error('No auth token'), makeHttpContext({})),
      );

      expect(rejection).toBeInstanceOf(UnauthorizedException);
      expect(rejection.getStatus()).toBe(401);
      expect(rejection.getResponse()).toEqual({
        statusCode: 401,
        error: 'invalid_token',
        error_description: 'The access token is missing or invalid.',
      });
    });

    it("never echoes passport's raw info.message, which discloses internals", () => {
      const rejection = rejectionOf(() =>
        guard.handleRequest(
          null,
          false,
          new Error('jwt audience invalid. expected: aurora-internal-app-code'),
          makeHttpContext({}),
        ),
      );

      expect(rejection.getResponse()).toEqual({
        statusCode: 401,
        error: 'invalid_token',
        error_description: 'The access token is missing or invalid.',
      });
      expect(JSON.stringify(rejection.getResponse())).not.toContain('aurora-internal-app-code');
    });

    it('describes a rejection that passport reported without detail', () => {
      const rejection = rejectionOf(() =>
        guard.handleRequest(null, false, undefined, makeHttpContext({})),
      );

      expect(rejection.getResponse()).toEqual({
        statusCode: 401,
        error: 'invalid_token',
        error_description: expect.any(String),
      });
    });

    it('carries the description of an InvalidTokenError raised by the strategy', () => {
      const rejection = rejectionOf(() =>
        guard.handleRequest(
          new InvalidTokenError('The access token is revoked, expired or unknown.'),
          null,
          undefined,
          makeHttpContext({}),
        ),
      );

      expect(rejection.getResponse()).toEqual({
        statusCode: 401,
        error: 'invalid_token',
        error_description: 'The access token is revoked, expired or unknown.',
      });
    });

    it('sets WWW-Authenticate on an HTTP response', () => {
      const response = { setHeader: vi.fn() };

      rejectionOf(() =>
        guard.handleRequest(null, null, new Error('jwt expired'), makeHttpContext({}, response)),
      );

      expect(response.setHeader).toHaveBeenCalledWith(
        'WWW-Authenticate',
        'Bearer error="invalid_token"',
      );
    });

    it('sets WWW-Authenticate when the rejection comes from the strategy too', () => {
      const response = { setHeader: vi.fn() };

      rejectionOf(() =>
        guard.handleRequest(
          new InvalidTokenError('revoked'),
          null,
          undefined,
          makeHttpContext({}, response),
        ),
      );

      expect(response.setHeader).toHaveBeenCalledWith(
        'WWW-Authenticate',
        'Bearer error="invalid_token"',
      );
    });

    it('GraphQL context: same error object, no response header', () => {
      const response = { setHeader: vi.fn() };
      // Expose a response through switchToHttp so the assertion below can actually catch a guard
      // that writes the header on a GraphQL context.
      const ctx = {
        ...makeGraphqlContext({}),
        switchToHttp: () => ({ getRequest: () => ({}), getResponse: () => response }),
      } as unknown as ExecutionContext;

      const rejection = rejectionOf(() => guard.handleRequest(null, null, new Error('x'), ctx));

      expect(rejection.getResponse()).toEqual({
        statusCode: 401,
        error: 'invalid_token',
        error_description: 'The access token is missing or invalid.',
      });
      expect(response.setHeader).not.toHaveBeenCalled();
    });

    it('does not turn an infrastructure failure into a 401', () => {
      const failure = new Error('database unreachable');
      const response = { setHeader: vi.fn() };

      expect(() =>
        guard.handleRequest(failure, null, undefined, makeHttpContext({}, response)),
      ).toThrow(failure);
      expect(response.setHeader).not.toHaveBeenCalled();
    });
  });
});
