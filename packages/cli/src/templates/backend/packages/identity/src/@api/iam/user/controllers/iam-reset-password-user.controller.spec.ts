import { IamResetPasswordUserHandler } from '@app/iam/user/index.js';
import { AuthenticationJwtGuard, AuthorizationPermissionsGuard } from '@aurora/modules/index.js';
import { ThrottlerGuard } from '@nestjs/throttler';
import type { Mock } from 'vitest';
import { IamResetPasswordUserController } from './iam-reset-password-user.controller.js';

describe('IamResetPasswordUserController', () => {
  let handler: { main: Mock };
  let controller: IamResetPasswordUserController;

  beforeEach(() => {
    handler = { main: vi.fn().mockResolvedValue(true) };
    controller = new IamResetPasswordUserController(
      handler as unknown as IamResetPasswordUserHandler,
    );
  });

  describe('transport', () => {
    it('forwards ONLY token and password: an extra id or accountId never selects the target', async () => {
      const body = { token: 'tok', password: 'A-valid-password-1', id: 'victim', accountId: 'v' };

      await expect(controller.main(body)).resolves.toBe(true);

      expect(handler.main).toHaveBeenCalledTimes(1);
      expect(handler.main).toHaveBeenCalledWith({ token: 'tok', password: 'A-valid-password-1' });
    });

    it('binds nothing but the body: no auditing, timezone or constraint parameter', () => {
      const routeArguments = Reflect.getMetadata(
        '__routeArguments__',
        IamResetPasswordUserController,
        'main',
      ) as Record<string, unknown>;

      expect(Object.keys(routeArguments)).toHaveLength(1);
    });

    it('answers HTTP 200', () => {
      expect(
        Reflect.getMetadata('__httpCode__', IamResetPasswordUserController.prototype.main),
      ).toBe(200);
    });
  });

  describe('public access', () => {
    it('carries no @Auth: no authentication or permission guard, no permissions metadata', () => {
      const classGuards: unknown[] =
        Reflect.getMetadata('__guards__', IamResetPasswordUserController) ?? [];
      const methodGuards: unknown[] =
        Reflect.getMetadata('__guards__', IamResetPasswordUserController.prototype.main) ?? [];

      expect([...classGuards, ...methodGuards]).not.toContain(AuthenticationJwtGuard);
      expect([...classGuards, ...methodGuards]).not.toContain(AuthorizationPermissionsGuard);
      expect(Reflect.getMetadata('permissions', IamResetPasswordUserController)).toBeUndefined();
    });
  });

  describe('throttling', () => {
    it('attaches ThrottlerGuard to the handler', () => {
      const guards: unknown[] =
        Reflect.getMetadata('__guards__', IamResetPasswordUserController.prototype.main) ?? [];

      expect(guards).toContain(ThrottlerGuard);
    });

    it('reads its budget from THROTTLE_IAM_PASSWORD_RESET_LIMIT and THROTTLE_IAM_PASSWORD_RESET_TTL_MS', async () => {
      vi.stubEnv('THROTTLE_IAM_PASSWORD_RESET_LIMIT', '3');
      vi.stubEnv('THROTTLE_IAM_PASSWORD_RESET_TTL_MS', '1234');
      vi.resetModules();

      const { IamResetPasswordUserController: Fresh } =
        await import('./iam-reset-password-user.controller.js');

      expect(Reflect.getMetadata('THROTTLER:LIMITdefault', Fresh.prototype.main)).toBe(3);
      expect(Reflect.getMetadata('THROTTLER:TTLdefault', Fresh.prototype.main)).toBe(1234);

      vi.unstubAllEnvs();
    });

    it('defaults to 5 requests per 60 seconds', async () => {
      delete process.env.THROTTLE_IAM_PASSWORD_RESET_LIMIT;
      delete process.env.THROTTLE_IAM_PASSWORD_RESET_TTL_MS;
      vi.resetModules();

      const { IamResetPasswordUserController: Fresh } =
        await import('./iam-reset-password-user.controller.js');

      expect(Reflect.getMetadata('THROTTLER:LIMITdefault', Fresh.prototype.main)).toBe(5);
      expect(Reflect.getMetadata('THROTTLER:TTLdefault', Fresh.prototype.main)).toBe(60_000);
    });
  });
});
