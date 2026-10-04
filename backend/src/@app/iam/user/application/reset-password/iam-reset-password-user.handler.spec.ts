import { IamDrizzleUserRepository } from '@app/iam/user/infrastructure/drizzle/iam-drizzle-user.repository.js';
import { exemptionCovers } from '@aurorajs.dev/core-back';
import {
  IAM_ACCOUNT_SESSION_REVOKER,
  type IIamAccountSessionRevoker,
} from '@bridges/iam/account-session/index.js';
import { BadRequestException } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { createHash } from 'node:crypto';
import type { Mock } from 'vitest';
import { IamResetPasswordUserHandler } from './iam-reset-password-user.handler.js';

const TOKEN = 'tok_ABC-123_secret-value-43-chars-xxxxxxxxxxxxxx';
const PASSWORD = 'A-valid-password-1';
const ACCOUNT_ID = 'account-1';

describe('IamResetPasswordUserHandler', () => {
  let repository: { consumePasswordResetToken: Mock };
  let sessionRevoker: { revokeAllForAccounts: Mock };
  let handler: IamResetPasswordUserHandler;

  beforeEach(() => {
    repository = {
      consumePasswordResetToken: vi.fn().mockResolvedValue({ id: 'user-1', accountId: ACCOUNT_ID }),
    };
    sessionRevoker = { revokeAllForAccounts: vi.fn().mockResolvedValue(undefined) };
    handler = new IamResetPasswordUserHandler(
      repository as unknown as IamDrizzleUserRepository,
      sessionRevoker as unknown as IIamAccountSessionRevoker,
    );
  });

  // `async` on purpose: @Sanitize wraps `main` in a synchronous function, so a validation failure
  // throws instead of returning a rejected promise.
  const reset = async (
    overrides: Partial<{ token: string; password: string }> = {},
  ): Promise<boolean> => handler.main({ token: TOKEN, password: PASSWORD, ...overrides });

  it('wires the session revoker through the IAM_ACCOUNT_SESSION_REVOKER port token', () => {
    const params = Reflect.getMetadata('self:paramtypes', IamResetPasswordUserHandler) as
      { index: number; param: unknown }[] | undefined;

    expect(params).toEqual(
      expect.arrayContaining([{ index: 1, param: IAM_ACCOUNT_SESSION_REVOKER }]),
    );
  });

  describe('password validation (the @Sanitize pipeline runs before main)', () => {
    it('refuses a too-short password with a 400 and never touches the token', async () => {
      const error = await reset({ password: 'short' }).catch((e: unknown) => e);

      expect(error).toBeInstanceOf(BadRequestException);
      expect((error as BadRequestException).getStatus()).toBe(400);
      expect(repository.consumePasswordResetToken).not.toHaveBeenCalled();
      expect(sessionRevoker.revokeAllForAccounts).not.toHaveBeenCalled();
    });

    it.each([
      ['a missing token', { token: undefined }],
      ['an empty token', { token: '' }],
      ['a missing password', { password: undefined }],
      ['an empty password', { password: '' }],
    ])('refuses %s with a 400 and never touches the token', async (_label, overrides) => {
      const error = await reset(overrides as Partial<{ token: string; password: string }>).catch(
        (e: unknown) => e,
      );

      expect(error).toBeInstanceOf(BadRequestException);
      expect((error as BadRequestException).getStatus()).toBe(400);
      expect(repository.consumePasswordResetToken).not.toHaveBeenCalled();
      expect(sessionRevoker.revokeAllForAccounts).not.toHaveBeenCalled();
    });
  });

  describe('token refused (unknown, used, expired or superseded)', () => {
    it('answers the translated 400 and revokes nothing', async () => {
      repository.consumePasswordResetToken.mockResolvedValue(null);

      const error = await reset().catch((e: unknown) => e);

      expect(error).toBeInstanceOf(BadRequestException);
      expect((error as BadRequestException).getStatus()).toBe(400);
      expect((error as BadRequestException).getResponse()).toEqual({
        statusCode: 400,
        message: expect.any(String),
        translation: 'iam.error.invalidPasswordResetToken',
      });
      expect(sessionRevoker.revokeAllForAccounts).not.toHaveBeenCalled();
    });
  });

  describe('token accepted', () => {
    it('looks the token up by its SHA-256 digest, never by the plain token', async () => {
      await reset();

      const [digest] = repository.consumePasswordResetToken.mock.calls[0];
      expect(digest).toBe(createHash('sha256').update(TOKEN).digest('hex'));
      expect(digest).not.toBe(TOKEN);
    });

    it('writes a bcrypt hash that matches the plaintext, never the plaintext', async () => {
      await reset();

      const [, hash] = repository.consumePasswordResetToken.mock.calls[0];
      expect(hash).not.toBe(PASSWORD);
      expect(hash).toMatch(/^\$2[aby]\$/);
      expect(bcrypt.compareSync(PASSWORD, hash)).toBe(true);
    });

    it('hands the repository a genuine IamUser/rememberToken exemption', async () => {
      await reset();

      const exemption = repository.consumePasswordResetToken.mock.calls[0][2];
      expect(exemptionCovers(exemption, 'IamUser', 'rememberToken')).toBe(true);
      expect(exemptionCovers(exemption, 'IamUser', 'password')).toBe(false);
      expect(exemptionCovers(exemption, 'OAuthAccessToken', 'rememberToken')).toBe(false);
    });

    it('revokes every session of the account after the write and answers true', async () => {
      const order: string[] = [];
      repository.consumePasswordResetToken.mockImplementation(async () => {
        order.push('write');
        return { id: 'user-1', accountId: ACCOUNT_ID };
      });
      sessionRevoker.revokeAllForAccounts.mockImplementation(async () => {
        order.push('revoke');
      });

      await expect(reset()).resolves.toBe(true);

      expect(sessionRevoker.revokeAllForAccounts).toHaveBeenCalledWith([ACCOUNT_ID]);
      expect(order).toEqual(['write', 'revoke']);
    });

    it('awaits the revocation: a failure propagates', async () => {
      sessionRevoker.revokeAllForAccounts.mockRejectedValue(new Error('revoker down'));

      await expect(reset()).rejects.toThrow('revoker down');
    });
  });
});
