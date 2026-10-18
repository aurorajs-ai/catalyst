/**
 * Unit test for AuthorizationPermissionsGuard.canActivate.
 *
 * The guard CLASS is exercised directly with faked ExecutionContexts (REST and GraphQL) and a
 * faked Reflector, so no TestingModule is needed. The request is resolved by the real
 * Api.getRequestFromExecutionContext.
 */
import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AuthorizationPermissionsGuard } from './authorization-permissions.guard.js';

const makeAccount = (all: string[]) => ({ user: { dPermissions: { all } } });

function makeHttpContext(request: unknown): ExecutionContext {
  return {
    getType: () => 'http',
    switchToHttp: () => ({ getRequest: () => request }),
    getClass: () => ({ name: 'TestController' }),
    getHandler: () => ({ name: 'testHandler' }),
    getArgs: () => [],
    getArgByIndex: () => undefined,
  } as unknown as ExecutionContext;
}

function makeGraphqlContext(request: unknown): ExecutionContext {
  const args = [null, null, { req: request }, null];
  return {
    getType: () => 'graphql',
    switchToHttp: () => ({ getRequest: () => ({}) }),
    getClass: () => ({ name: 'TestResolver' }),
    getHandler: () => ({ name: 'testQuery' }),
    getArgs: () => args,
    getArgByIndex: (index: number) => args[index],
  } as unknown as ExecutionContext;
}

describe('AuthorizationPermissionsGuard', () => {
  const reflector = { get: vi.fn() };
  let guard: AuthorizationPermissionsGuard;

  beforeEach(() => {
    reflector.get.mockReset();
    guard = new AuthorizationPermissionsGuard(reflector as unknown as Reflector);
  });

  const contexts = [
    ['REST', makeHttpContext],
    ['GraphQL', makeGraphqlContext],
  ] as const;

  describe.each(contexts)('%s context', (_name, makeContext) => {
    it('allows access when the endpoint declares no permissions', () => {
      reflector.get.mockReturnValue(undefined);

      const ctx = makeContext(makeAccount([]));

      expect(guard.canActivate(ctx)).toBe(true);
      expect(reflector.get).toHaveBeenCalledWith('permissions', ctx.getClass());
    });

    it('allows access when the endpoint declares an empty permission list', () => {
      reflector.get.mockReturnValue([]);

      expect(guard.canActivate(makeContext(makeAccount([])))).toBe(true);
    });

    it('allows access when the account holds one of the required permissions', () => {
      reflector.get.mockReturnValue(['iam.account.get', 'iam.account.update']);

      expect(guard.canActivate(makeContext(makeAccount(['iam.account.update', 'other'])))).toBe(
        true,
      );
    });

    it('throws ForbiddenException (403) when the account lacks the required permissions', () => {
      reflector.get.mockReturnValue(['iam.account.get', 'iam.account.update']);
      const ctx = makeContext(makeAccount(['unrelated.permission']));

      let thrown: unknown;
      try {
        guard.canActivate(ctx);
      } catch (error) {
        thrown = error;
      }

      expect(reflector.get).toHaveBeenCalledWith('permissions', ctx.getClass());
      expect(thrown).toBeInstanceOf(ForbiddenException);
      const exception = thrown as ForbiddenException;
      expect(exception.getStatus()).toBe(403);
      expect(exception.getResponse()).toEqual({
        statusCode: 403,
        message:
          'Forbidden resource, requires the following permissions iam.account.get, iam.account.update',
        error: 'Forbidden',
      });
    });
  });
});
