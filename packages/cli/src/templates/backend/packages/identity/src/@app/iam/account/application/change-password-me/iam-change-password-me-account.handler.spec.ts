import { IamAccount } from '@api/graphql.js';
import { IamFindAccountByIdService } from '@app/iam/account/index.js';
import {
  IamFindUserByIdService,
  IamFindUserByUsernamePasswordService,
  IamUpdateUserByIdHandler,
  IamUpdateUserByIdService,
} from '@app/iam/user/index.js';
import { IAM_ACCOUNT_SESSION_REVOKER } from '@bridges/iam/account-session/index.js';
import { mapToAuthenticatedAccount } from '@bridges/iam/account/adapters/iam-account-loader.adapter.js';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Test, TestingModule } from '@nestjs/testing';
import * as bcrypt from 'bcrypt';
import type { Mock } from 'vitest';
import { IamChangePasswordMeAccountHandler } from './iam-change-password-me-account.handler.js';

const ACCOUNT_ID = 'a1111111-a111-4111-8111-111111111111';
const USER_ID = 'e1111111-e111-4111-8111-111111111111';
const STORED_USERNAME = 'ada.stored';
const CURRENT_PASSWORD = 'Current1!';
const NEW_PASSWORD = 'Brand-new-Pass2!';

// The JWT principal carries a username that differs from the stored one on purpose: the verifier
// must be fed the stored value, not whatever the request context says.
const buildPrincipal = (): IamAccount =>
  mapToAuthenticatedAccount({
    id: ACCOUNT_ID,
    username: 'ada.from.jwt',
    user: { id: USER_ID, name: 'Ada' },
  } as unknown as IamAccount) as unknown as IamAccount;

describe('IamChangePasswordMeAccountHandler', () => {
  let handler: IamChangePasswordMeAccountHandler;
  let findAccountById: { main: Mock };
  let verifier: { main: Mock };
  let findUserById: { main: Mock };
  let updateUserById: { main: Mock };
  let sessionRevoker: { revokeAllForAccounts: Mock };

  beforeEach(async () => {
    findAccountById = {
      main: vi.fn().mockResolvedValue({
        id: ACCOUNT_ID,
        username: STORED_USERNAME,
        managedBy: null,
      }),
    };
    verifier = { main: vi.fn().mockResolvedValue({ id: USER_ID, accountId: ACCOUNT_ID }) };
    findUserById = {
      main: vi.fn().mockResolvedValue({ id: USER_ID, accountId: ACCOUNT_ID, name: 'Ada' }),
    };
    updateUserById = { main: vi.fn().mockResolvedValue(undefined) };
    sessionRevoker = { revokeAllForAccounts: vi.fn().mockResolvedValue(undefined) };

    // The REAL IamUpdateUserByIdHandler is wired (only its services are mocked): it owns the
    // bcrypt hashing (@ApplySchema) and the revocation, so a handler that bypassed it and wrote
    // through the user update service directly would store plain text and fail these tests.
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        IamChangePasswordMeAccountHandler,
        IamUpdateUserByIdHandler,
        { provide: EventEmitter2, useValue: { emit: vi.fn() } },
        { provide: IamFindAccountByIdService, useValue: findAccountById },
        { provide: IamFindUserByUsernamePasswordService, useValue: verifier },
        { provide: IamFindUserByIdService, useValue: findUserById },
        { provide: IamUpdateUserByIdService, useValue: updateUserById },
        { provide: IAM_ACCOUNT_SESSION_REVOKER, useValue: sessionRevoker },
      ],
    }).compile();

    handler = module.get(IamChangePasswordMeAccountHandler);
  });

  const change = (
    overrides: { currentPassword?: string; newPassword?: string } = {},
  ): Promise<boolean> =>
    handler.main(
      { currentPassword: CURRENT_PASSWORD, newPassword: NEW_PASSWORD, ...overrides },
      buildPrincipal(),
    );

  describe('verification of the current password', () => {
    it('hands the login verifier the STORED username of the JWT account and the current password', async () => {
      await change();

      expect(findAccountById.main.mock.calls[0][0]).toBe(ACCOUNT_ID);
      expect(verifier.main).toHaveBeenCalledWith(STORED_USERNAME, CURRENT_PASSWORD);
    });

    it('refuses with the translated 400 when the verifier answers null, and writes and revokes nothing', async () => {
      verifier.main.mockResolvedValue(null);

      const error = await change().catch((e: unknown) => e);

      expect(error).toBeInstanceOf(BadRequestException);
      const body = (error as BadRequestException).getResponse();
      expect((error as BadRequestException).getStatus()).toBe(400);
      expect(body).toEqual({
        statusCode: 400,
        message: expect.any(String),
        translation: 'iam.error.wrongCurrentPassword',
      });
      expect(body).not.toHaveProperty('placeholders');
      expect(updateUserById.main).not.toHaveBeenCalled();
      expect(sessionRevoker.revokeAllForAccounts).not.toHaveBeenCalled();
    });

    it('throws NotFound and never verifies when the token account no longer exists', async () => {
      findAccountById.main.mockResolvedValue(null);

      await expect(change()).rejects.toBeInstanceOf(NotFoundException);
      expect(verifier.main).not.toHaveBeenCalled();
    });

    it.each([
      ['an empty new password', { newPassword: '' }],
      ['a missing new password', { newPassword: undefined as unknown as string }],
      ['a missing current password', { currentPassword: undefined as unknown as string }],
    ])('refuses %s with a 400 before spending a login attempt', async (_label, overrides) => {
      await expect(change(overrides)).rejects.toBeInstanceOf(BadRequestException);

      expect(verifier.main).not.toHaveBeenCalled();
      expect(updateUserById.main).not.toHaveBeenCalled();
    });
  });

  describe('writing the new password', () => {
    it('stores a bcrypt hash of the new password, never the plain text', async () => {
      await expect(change()).resolves.toBe(true);

      expect(updateUserById.main).toHaveBeenCalledTimes(1);
      const written = updateUserById.main.mock.calls[0][0] as { id: string; password: string };
      expect(written.id).toBe(USER_ID);
      expect(written.password).not.toBe(NEW_PASSWORD);
      expect(await bcrypt.compare(NEW_PASSWORD, written.password)).toBe(true);
    });

    it('revokes every session of the JWT account, after the write', async () => {
      await change();

      expect(sessionRevoker.revokeAllForAccounts).toHaveBeenCalledTimes(1);
      expect(sessionRevoker.revokeAllForAccounts).toHaveBeenCalledWith([ACCOUNT_ID]);
      expect(updateUserById.main.mock.invocationCallOrder[0]).toBeLessThan(
        sessionRevoker.revokeAllForAccounts.mock.invocationCallOrder[0],
      );
    });

    it('fails the request when the revocation fails (the new password is already stored)', async () => {
      sessionRevoker.revokeAllForAccounts.mockRejectedValue(new Error('revocation down'));

      await expect(change()).rejects.toThrow('revocation down');
    });

    it('succeeds for an account managed by another module (the owner is not blocked)', async () => {
      findAccountById.main.mockResolvedValue({
        id: ACCOUNT_ID,
        username: STORED_USERNAME,
        managedBy: 'business-partner-portal',
      });

      await expect(change()).resolves.toBe(true);
      expect(updateUserById.main).toHaveBeenCalledTimes(1);
    });
  });
});
