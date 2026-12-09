import { IamAccount, IamUpdateMeAccountInput } from '@api/graphql.js';
import {
  IamFindAccountByIdService,
  IamGetAccountsService,
  IamUpdateAccountByIdService,
} from '@app/iam/account/index.js';
import {
  IamFindUserByIdService,
  IamFindUserByUsernamePasswordService,
  IamUpdateUserByIdHandler,
  IamUpdateUserByIdService,
} from '@app/iam/user/index.js';
import { IAM_ACCOUNT_SESSION_REVOKER } from '@bridges/iam/account-session/index.js';
import { mapToAuthenticatedAccount } from '@bridges/iam/account/adapters/iam-account-loader.adapter.js';
import { BadRequestException, ConflictException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Test, TestingModule } from '@nestjs/testing';
import type { Mock } from 'vitest';
import { IamUpdateMeAccountHandler } from './iam-update-me-account.handler.js';

const ACCOUNT_ID = 'a1111111-a111-4111-8111-111111111111';
const CURRENT_PASSWORD = 'Current-1!';
const OTHER_ACCOUNT_ID = 'a2222222-a222-4222-8222-222222222222';
const USER_ID = 'e1111111-e111-4111-8111-111111111111';
const LANG_ID = '4470b5ab-9d57-4c9d-a68f-5bf8e32f543a';
const PNG_DATA_URI =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAgAAAAICAIAAABLbSncAAAAEUlEQVR4nGM4YWSEFTEMLQkAc/tLAZi7j8gAAAAASUVORK5CYII=';
const SVG_DATA_URI = `data:image/svg+xml;base64,${Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>').toString('base64')}`;

const buildExisting = (overrides: Record<string, unknown> = {}): IamAccount =>
  ({
    id: ACCOUNT_ID,
    email: 'ada@example.com',
    username: 'ada',
    managedBy: null,
    user: { id: USER_ID, accountId: ACCOUNT_ID, name: 'Ada', avatar: PNG_DATA_URI },
    ...overrides,
  }) as unknown as IamAccount;

// Routed through the real mapper so the principal has the shape the guard places on the request.
const buildPrincipal = (): IamAccount =>
  mapToAuthenticatedAccount({
    id: ACCOUNT_ID,
    username: 'ada',
    user: { id: USER_ID, name: 'Ada' },
  } as unknown as IamAccount) as unknown as IamAccount;

describe('IamUpdateMeAccountHandler', () => {
  let handler: IamUpdateMeAccountHandler;
  let eventEmitter: { emit: Mock };
  let findAccountById: { main: Mock };
  let getAccounts: { main: Mock };
  let updateAccountById: { main: Mock };
  let findUserById: { main: Mock };
  let updateUserById: { main: Mock };
  let sessionRevoker: { revokeAllForAccounts: Mock };
  let verifier: { main: Mock };

  beforeEach(async () => {
    eventEmitter = { emit: vi.fn() };
    findAccountById = { main: vi.fn().mockResolvedValue(buildExisting()) };
    getAccounts = { main: vi.fn().mockResolvedValue([]) };
    updateAccountById = { main: vi.fn().mockResolvedValue(undefined) };
    findUserById = {
      main: vi.fn().mockResolvedValue({
        id: USER_ID,
        accountId: ACCOUNT_ID,
        name: 'Ada',
        avatar: PNG_DATA_URI,
      }),
    };
    updateUserById = { main: vi.fn().mockResolvedValue(undefined) };
    sessionRevoker = { revokeAllForAccounts: vi.fn().mockResolvedValue(undefined) };
    verifier = { main: vi.fn().mockResolvedValue({ id: USER_ID, accountId: ACCOUNT_ID }) };

    // The REAL IamUpdateUserByIdHandler is wired (only its services are mocked), so what the user
    // update service receives is what would reach the repository: schema applied, delta computed.
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        IamUpdateMeAccountHandler,
        IamUpdateUserByIdHandler,
        { provide: EventEmitter2, useValue: eventEmitter },
        { provide: IamFindAccountByIdService, useValue: findAccountById },
        { provide: IamGetAccountsService, useValue: getAccounts },
        { provide: IamUpdateAccountByIdService, useValue: updateAccountById },
        { provide: IamFindUserByIdService, useValue: findUserById },
        { provide: IamUpdateUserByIdService, useValue: updateUserById },
        { provide: IamFindUserByUsernamePasswordService, useValue: verifier },
        { provide: IAM_ACCOUNT_SESSION_REVOKER, useValue: sessionRevoker },
      ],
    }).compile();

    handler = module.get(IamUpdateMeAccountHandler);
  });

  const update = (payload: IamUpdateMeAccountInput): Promise<IamAccount> =>
    handler.main(payload, buildPrincipal());

  const accountWrites = () => updateAccountById.main.mock.calls.map((call) => call[0]);
  const userWrites = () => updateUserById.main.mock.calls.map((call) => call[0]);

  describe('target and accepted data', () => {
    it('targets the JWT account and its own user, never an id from the payload', async () => {
      await update({
        email: 'new@example.com',
        currentPassword: CURRENT_PASSWORD,
        user: { name: 'Augusta' },
      });

      expect(findAccountById.main.mock.calls[0][0]).toBe(ACCOUNT_ID);
      expect(accountWrites()).toEqual([{ id: ACCOUNT_ID, email: 'new@example.com' }]);
      expect(userWrites()).toEqual([{ id: USER_ID, name: 'Augusta' }]);
    });

    it('persists email, username and the user personal data together', async () => {
      await update({
        email: 'new@example.com',
        currentPassword: CURRENT_PASSWORD,
        username: 'augusta',
        user: { name: 'Augusta', surname: 'King', mobile: '+34600111222', langId: LANG_ID },
      });

      expect(accountWrites()).toEqual([
        { id: ACCOUNT_ID, email: 'new@example.com', username: 'augusta' },
      ]);
      expect(userWrites()).toEqual([
        { id: USER_ID, name: 'Augusta', surname: 'King', mobile: '+34600111222', langId: LANG_ID },
      ]);
    });

    it('ignores id, roleIds, tenantIds, scopes, isActive and user.password: they reach no service and revoke nothing', async () => {
      const hostile = {
        id: OTHER_ACCOUNT_ID,
        roleIds: ['r1111111-r111-4111-8111-111111111111'],
        tenantIds: ['t1111111-t111-4111-8111-111111111111'],
        scopes: ['admin'],
        isActive: false,
        user: { name: 'Augusta', password: 'Hacked-1!' },
      } as unknown as IamUpdateMeAccountInput;

      await update(hostile);

      expect(findAccountById.main.mock.calls[0][0]).toBe(ACCOUNT_ID);
      // No account-level change was asked for: the account service is not even called.
      expect(accountWrites()).toEqual([]);
      expect(userWrites()).toEqual([{ id: USER_ID, name: 'Augusta' }]);
      expect(sessionRevoker.revokeAllForAccounts).not.toHaveBeenCalled();
    });

    it('applies the user block only to an account that has a user', async () => {
      findAccountById.main.mockResolvedValue(buildExisting({ user: null }));

      await update({
        email: 'new@example.com',
        currentPassword: CURRENT_PASSWORD,
        user: { name: 'Augusta' },
      });

      expect(accountWrites()).toEqual([{ id: ACCOUNT_ID, email: 'new@example.com' }]);
      expect(userWrites()).toEqual([]);
    });

    it('rejects an over-length username through the field schema, writing nothing', async () => {
      await expect(update({ username: 'x'.repeat(129) })).rejects.toBeInstanceOf(
        BadRequestException,
      );

      expect(accountWrites()).toEqual([]);
      expect(userWrites()).toEqual([]);
    });
  });

  describe('uniqueness', () => {
    it('refuses a taken email with the 409 body (statusCode, translation, params) and writes nothing', async () => {
      getAccounts.main.mockResolvedValue([{ id: OTHER_ACCOUNT_ID, email: 'taken@example.com' }]);

      const error = await update({
        email: 'taken@example.com',
        currentPassword: CURRENT_PASSWORD,
      }).catch((e: unknown) => e);

      expect(error).toBeInstanceOf(ConflictException);
      expect((error as ConflictException).getResponse()).toEqual({
        statusCode: 409,
        message: expect.any(String),
        translation: 'iam.error.uniqueEmail',
        params: { email: 'taken@example.com' },
      });
      expect(accountWrites()).toEqual([]);
      expect(userWrites()).toEqual([]);
    });

    it('refuses a taken username with the 409 body and writes nothing', async () => {
      getAccounts.main.mockResolvedValue([{ id: OTHER_ACCOUNT_ID, username: 'taken' }]);

      const error = await update({ username: 'taken' }).catch((e: unknown) => e);

      expect(error).toBeInstanceOf(ConflictException);
      expect((error as ConflictException).getResponse()).toEqual({
        statusCode: 409,
        message: expect.any(String),
        translation: 'iam.error.uniqueUsername',
        params: { username: 'taken' },
      });
      expect(accountWrites()).toEqual([]);
    });

    it('does not treat keeping its own email and username as a collision', async () => {
      await expect(
        update({ email: 'ada@example.com', username: 'ada', user: { name: 'Augusta' } }),
      ).resolves.toBeDefined();

      expect(getAccounts.main).not.toHaveBeenCalled();
      expect(userWrites()).toEqual([{ id: USER_ID, name: 'Augusta' }]);
    });
  });

  describe('email change requires the current password', () => {
    const wrongPasswordBody = {
      statusCode: 400,
      message: expect.any(String),
      translation: 'iam.error.wrongCurrentPassword',
    };

    it('refuses an email change without currentPassword, before the verifier and any write', async () => {
      const error = await update({ email: 'new@example.com' }).catch((e: unknown) => e);

      expect(error).toBeInstanceOf(BadRequestException);
      expect((error as BadRequestException).getResponse()).toMatchObject({
        statusCode: 400,
        translation: 'iam.error.currentPasswordRequired',
      });
      expect(verifier.main).not.toHaveBeenCalled();
      expect(getAccounts.main).not.toHaveBeenCalled();
      expect(accountWrites()).toEqual([]);
    });

    it('refuses an empty currentPassword the same way', async () => {
      const error = await update({ email: 'new@example.com', currentPassword: '' }).catch(
        (e: unknown) => e,
      );

      expect((error as BadRequestException).getResponse()).toMatchObject({
        translation: 'iam.error.currentPasswordRequired',
      });
      expect(verifier.main).not.toHaveBeenCalled();
    });

    it.each([null, '', '   '])(
      'refuses clearing the email (%j) without currentPassword: it cuts off account recovery',
      async (email) => {
        const error = await update({ email }).catch((e: unknown) => e);

        expect((error as BadRequestException).getResponse()).toMatchObject({
          translation: 'iam.error.currentPasswordRequired',
        });
        expect(verifier.main).not.toHaveBeenCalled();
        expect(accountWrites()).toEqual([]);
      },
    );

    it('refuses a wrong password with the shared 400 body and writes nothing', async () => {
      verifier.main.mockResolvedValue(null);

      const error = await update({
        email: 'new@example.com',
        currentPassword: 'nope',
        user: { name: 'Augusta' },
      }).catch((e: unknown) => e);

      expect(error).toBeInstanceOf(BadRequestException);
      expect((error as BadRequestException).getResponse()).toEqual(wrongPasswordBody);
      expect(getAccounts.main).not.toHaveBeenCalled();
      expect(accountWrites()).toEqual([]);
      expect(userWrites()).toEqual([]);
    });

    it('verifies against the STORED username, not the requested one', async () => {
      await update({
        email: 'new@example.com',
        username: 'augusta',
        currentPassword: CURRENT_PASSWORD,
      });

      expect(verifier.main).toHaveBeenCalledWith('ada', CURRENT_PASSWORD);
    });

    it('writes the new email once the password is right, and never persists the password', async () => {
      await update({ email: 'new@example.com', currentPassword: CURRENT_PASSWORD });

      expect(accountWrites()).toEqual([{ id: ACCOUNT_ID, email: 'new@example.com' }]);
      expect(JSON.stringify([accountWrites(), userWrites()])).not.toContain(CURRENT_PASSWORD);
    });

    it('does not ask for the password on a username-only change', async () => {
      await update({ username: 'augusta' });

      expect(verifier.main).not.toHaveBeenCalled();
      expect(accountWrites()).toEqual([{ id: ACCOUNT_ID, username: 'augusta' }]);
    });

    it('does not ask for the password when the email equals the stored one', async () => {
      await update({ email: 'ada@example.com', user: { name: 'Augusta' } });

      expect(verifier.main).not.toHaveBeenCalled();
      expect(userWrites()).toEqual([{ id: USER_ID, name: 'Augusta' }]);
    });
  });

  describe('avatar', () => {
    it('refuses an invalid avatar with the avatar-rule 400 and writes nothing', async () => {
      const error = await update({
        email: 'new@example.com',
        currentPassword: CURRENT_PASSWORD,
        user: { name: 'Augusta', avatar: SVG_DATA_URI },
      }).catch((e: unknown) => e);

      expect(error).toBeInstanceOf(BadRequestException);
      expect((error as BadRequestException).getResponse()).toMatchObject({
        statusCode: 400,
        translation: 'iam.error.avatarInvalidType',
        params: { mimetype: 'image/svg+xml' },
      });
      expect(getAccounts.main).not.toHaveBeenCalled();
      expect(accountWrites()).toEqual([]);
      expect(userWrites()).toEqual([]);
    });

    it('writes a valid data URI exactly as received', async () => {
      findUserById.main.mockResolvedValue({ id: USER_ID, accountId: ACCOUNT_ID, avatar: null });
      const received = PNG_DATA_URI;

      await update({ user: { avatar: received } });

      expect(userWrites()).toEqual([{ id: USER_ID, avatar: received }]);
    });

    it('writes null when the avatar is null (the photo is removed)', async () => {
      await update({ user: { avatar: null } });

      expect(userWrites()).toEqual([{ id: USER_ID, avatar: null }]);
    });
  });

  describe('managed accounts, result and event', () => {
    it('succeeds for an account managed by another module (the owner is not blocked)', async () => {
      findAccountById.main.mockResolvedValue(
        buildExisting({ managedBy: 'business-partner-portal' }),
      );

      await expect(update({ user: { mobile: '+34600111222' } })).resolves.toBeDefined();

      expect(userWrites()).toEqual([{ id: USER_ID, mobile: '+34600111222' }]);
    });

    it('returns the re-read account with its user, and emits iam.account.updated carrying its id', async () => {
      const reread = buildExisting({ email: 'new@example.com' });
      findAccountById.main.mockResolvedValueOnce(buildExisting()).mockResolvedValueOnce(reread);

      const result = await update({ email: 'new@example.com', currentPassword: CURRENT_PASSWORD });

      expect(result.id).toBe(ACCOUNT_ID);
      expect(result.email).toBe('new@example.com');
      expect(findAccountById.main.mock.calls[1][1]).toEqual({ relations: { user: true } });
      expect(eventEmitter.emit).toHaveBeenCalledWith(
        'iam.account.updated',
        expect.objectContaining({ payload: expect.objectContaining({ id: ACCOUNT_ID }) }),
      );
    });
  });
});
