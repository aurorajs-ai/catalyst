import type { McpConfiguration } from '@app/mcp/domain/index.js';
import type { AuthenticationJwtGuard } from '@aurora/modules/authentication/index.js';
import {
  ExecutionContext,
  ForbiddenException,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { McpGuard } from './mcp.guard.js';

const WITH_ACCESS = { all: ['mcp.access'] };

const CONFIGURATION: McpConfiguration = {
  resourceUrl: 'https://erp.example/mcp',
  resourcePath: 'mcp',
  metadataPath: '.well-known/oauth-protected-resource/mcp',
  metadataUrl: 'https://erp.example/.well-known/oauth-protected-resource/mcp',
  authorizationServer: 'https://erp.example',
};

function contextFor(request: { user?: unknown }): ExecutionContext {
  return {
    getType: () => 'http',
    switchToHttp: () => ({ getRequest: () => request }),
  } as unknown as ExecutionContext;
}

/** A JWT guard that authenticates and sets the principal, as passport does. */
function jwtGuardAuthenticating(user: unknown): AuthenticationJwtGuard {
  return {
    canActivate: vi.fn((context: ExecutionContext) => {
      context.switchToHttp().getRequest<{ user?: unknown }>().user = user;
      return true;
    }),
  } as unknown as AuthenticationJwtGuard;
}

describe('McpGuard', () => {
  it('lets through a token issued for the MCP resource', async () => {
    const guard = new McpGuard(
      jwtGuardAuthenticating({ audience: 'https://erp.example/mcp', dPermissions: WITH_ACCESS }),
      CONFIGURATION,
    );

    await expect(guard.canActivate(contextFor({}))).resolves.toBe(true);
  });

  it.each([
    ['holds other permissions only', { all: ['fixture.statefulItem.get'] }],
    ['has an empty permission list', { all: [] }],
    ['has no permission snapshot', undefined],
  ])(
    'refuses with 403 an account that %s, even with a valid MCP token',
    async (_label, dPermissions) => {
      const guard = new McpGuard(
        jwtGuardAuthenticating({ audience: CONFIGURATION.resourceUrl, dPermissions }),
        CONFIGURATION,
      );

      const refused = guard.canActivate(contextFor({}));

      await expect(refused).rejects.toBeInstanceOf(ForbiddenException);
      await expect(refused).rejects.toMatchObject({
        response: { statusCode: 403, error: 'forbidden' },
      });
    },
  );

  it('judges the audience before the permission: a wrong audience stays a 401', async () => {
    const guard = new McpGuard(
      jwtGuardAuthenticating({ audience: 'aurora', dPermissions: { all: [] } }),
      CONFIGURATION,
    );

    await expect(guard.canActivate(contextFor({}))).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it.each([
    ['an application token', 'aurora'],
    ['a different resource', 'https://erp.example/mcp/'],
    ['no audience', null],
  ])('refuses %s with 401 invalid_token', async (_label, audience) => {
    const guard = new McpGuard(
      jwtGuardAuthenticating({ audience, dPermissions: WITH_ACCESS }),
      CONFIGURATION,
    );

    const refused = guard.canActivate(contextFor({}));

    await expect(refused).rejects.toBeInstanceOf(UnauthorizedException);
    await expect(refused).rejects.toMatchObject({
      response: { statusCode: 401, error: 'invalid_token' },
    });
  });

  it('propagates the rejection of the JWT guard and never reads the audience', async () => {
    const rejection = new UnauthorizedException({ statusCode: 401, error: 'invalid_token' });
    const jwtGuard = {
      canActivate: vi.fn().mockRejectedValue(rejection),
    } as unknown as AuthenticationJwtGuard;
    const guard = new McpGuard(jwtGuard, CONFIGURATION);

    await expect(
      guard.canActivate(contextFor({ user: { audience: CONFIGURATION.resourceUrl } })),
    ).rejects.toBe(rejection);
  });

  it('answers 404 without authenticating when the MCP resource is not declared', async () => {
    const jwtGuard = jwtGuardAuthenticating({ audience: 'x' });
    const guard = new McpGuard(jwtGuard, undefined);

    await expect(guard.canActivate(contextFor({}))).rejects.toBeInstanceOf(NotFoundException);
    expect(jwtGuard.canActivate).not.toHaveBeenCalled();
  });
});
