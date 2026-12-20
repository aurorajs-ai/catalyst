import { IamAccount, IamUser } from '@api/graphql.js';
import { IamFindAccountByIdService } from '@app/iam/account/application/find/iam-find-account-by-id.service.js';
import { IamGetRolesService } from '@app/iam/role/index.js';
import { IamPermissions } from '@app/iam/shared/index.js';
import { DRIZZLE_CONNECTION } from '@aurorajs.dev/core-back';
import { IAM_ACCOUNT_SESSION_REVOKER } from '@bridges/iam/account-session/index.js';
import { NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Test, TestingModule } from '@nestjs/testing';
import type { Mock } from 'vitest';
import { IamFindUserByIdService } from '../find/iam-find-user-by-id.service.js';
import { IamDeleteUserByIdHandler } from './iam-delete-user-by-id.handler.js';
import { IamDeleteUserByIdService } from './iam-delete-user-by-id.service.js';

const USER_ID = 'u1111111-u111-4111-8111-111111111111';
const ACCOUNT_ID = 'a1111111-a111-4111-8111-111111111111';
const ROLE_SUDO = 'r5555555-r555-4555-8555-555555555555';

const buildUser = () => ({ id: USER_ID, accountId: ACCOUNT_ID }) as unknown as IamUser;
const buildAccount = (overrides: Partial<IamAccount> = {}) =>
  ({ id: ACCOUNT_ID, ...overrides }) as unknown as IamAccount;
const buildCaller = (permissions: string[] = ['iam.user.delete']) =>
  ({ id: 'c0', dPermissions: { all: permissions } }) as unknown as IamAccount;

describe('IamDeleteUserByIdHandler', () => {
  let handler: IamDeleteUserByIdHandler;
  let deleteByIdService: { main: Mock };
  let findByIdService: { main: Mock };
  let findAccountByIdService: { main: Mock };
  let getRolesService: { main: Mock };
  let sessionRevoker: { revokeAllForAccounts: Mock };
  let calls: string[];
  let db: { transaction: Mock };
  const TX = { name: 'own transaction' };

  beforeEach(async () => {
    calls = [];
    db = { transaction: vi.fn().mockImplementation(async (callback) => callback(TX)) };
    deleteByIdService = {
      main: vi.fn().mockImplementation(async () => {
        calls.push('delete');
      }),
    };
    findByIdService = { main: vi.fn().mockResolvedValue(buildUser()) };
    findAccountByIdService = { main: vi.fn().mockResolvedValue(buildAccount()) };
    getRolesService = { main: vi.fn().mockResolvedValue([]) };
    sessionRevoker = {
      revokeAllForAccounts: vi.fn().mockImplementation(async () => {
        calls.push('revoke');
      }),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        IamDeleteUserByIdHandler,
        { provide: EventEmitter2, useValue: { emit: vi.fn() } },
        { provide: IamDeleteUserByIdService, useValue: deleteByIdService },
        { provide: IamFindUserByIdService, useValue: findByIdService },
        { provide: IamFindAccountByIdService, useValue: findAccountByIdService },
        { provide: IamGetRolesService, useValue: getRolesService },
        { provide: DRIZZLE_CONNECTION, useValue: db },
        { provide: IAM_ACCOUNT_SESSION_REVOKER, useValue: sessionRevoker },
      ],
    }).compile();

    handler = module.get(IamDeleteUserByIdHandler);
  });

  it('throws NotFoundException when the user does not exist and touches nothing', async () => {
    findByIdService.main.mockResolvedValueOnce(null);

    await expect(handler.main(USER_ID, buildCaller())).rejects.toBeInstanceOf(NotFoundException);
    expect(deleteByIdService.main).not.toHaveBeenCalled();
    expect(sessionRevoker.revokeAllForAccounts).not.toHaveBeenCalled();
  });

  it('deletes the user, then revokes every session of its account, and returns the user', async () => {
    const result = await handler.main(USER_ID, buildCaller());

    expect(calls).toEqual(['delete', 'revoke']);
    expect(sessionRevoker.revokeAllForAccounts).toHaveBeenCalledWith([ACCOUNT_ID], {
      transaction: TX,
    });
    expect(result).toEqual(buildUser());
  });

  it('does not revoke when the delete fails', async () => {
    deleteByIdService.main.mockRejectedValueOnce(new Error('boom'));

    await expect(handler.main(USER_ID, buildCaller())).rejects.toThrow('boom');
    expect(sessionRevoker.revokeAllForAccounts).not.toHaveBeenCalled();
  });

  it('deletes and revokes in ONE transaction, so a failed revocation keeps the user', async () => {
    sessionRevoker.revokeAllForAccounts.mockRejectedValueOnce(new Error('db down'));

    await expect(handler.main(USER_ID, buildCaller())).rejects.toThrow('db down');

    // The failure leaves through the transaction callback, which is what rolls the delete back.
    expect(db.transaction).toHaveBeenCalledTimes(1);
    await expect(db.transaction.mock.results[0].value).rejects.toThrow('db down');
    expect(deleteByIdService.main).toHaveBeenCalledWith(
      USER_ID,
      undefined,
      expect.objectContaining({ repositoryOptions: { transaction: TX } }),
    );
  });

  it('joins the transaction of the caller for the delete and the revocation', async () => {
    const repositoryOptions = { transaction: { name: 'caller' } };
    const handlerMeta = { timezone: 'UTC', repositoryOptions };

    await handler.main(USER_ID, undefined, undefined, handlerMeta);

    expect(db.transaction).not.toHaveBeenCalled();
    expect(deleteByIdService.main).toHaveBeenCalledWith(USER_ID, undefined, handlerMeta);
    expect(sessionRevoker.revokeAllForAccounts).toHaveBeenCalledWith(
      [ACCOUNT_ID],
      repositoryOptions,
    );
  });

  it('never writes the account: it only reads it inside the caller transaction', async () => {
    const handlerMeta = { timezone: 'UTC', repositoryOptions: { transaction: {} } } as never;

    await handler.main(USER_ID, buildCaller(), undefined, handlerMeta);

    expect(findAccountByIdService.main).toHaveBeenCalledWith(
      ACCOUNT_ID,
      { relations: { roles: true } },
      handlerMeta,
    );
  });

  describe('managed record guard (BR-IAM-ACCOUNT-014)', () => {
    it('refuses to delete the user of an account managed by another module', async () => {
      findAccountByIdService.main.mockResolvedValueOnce(
        buildAccount({ managedBy: 'business-partner-portal' } as Partial<IamAccount>),
      );

      await expect(handler.main(USER_ID, buildCaller())).rejects.toMatchObject({
        response: { translation: 'iam.error.managedRecordLocked' },
      });
      expect(deleteByIdService.main).not.toHaveBeenCalled();
      expect(sessionRevoker.revokeAllForAccounts).not.toHaveBeenCalled();
    });

    it('lets the managing module delete the user of its own account', async () => {
      findAccountByIdService.main.mockResolvedValueOnce(
        buildAccount({ managedBy: 'business-partner-portal' } as Partial<IamAccount>),
      );

      await handler.main(USER_ID, undefined, undefined, {
        timezone: 'UTC',
        meta: { managedBy: 'business-partner-portal' },
      });

      expect(deleteByIdService.main).toHaveBeenCalledTimes(1);
    });
  });

  describe('SUDO guard (BR-IAM-ACCOUNT-018)', () => {
    const sudoAccount = () =>
      buildAccount({ roles: [{ id: ROLE_SUDO }] } as unknown as Partial<IamAccount>);
    const sudoRole = { id: ROLE_SUDO, permissions: [{ name: IamPermissions.SUDO }] };

    it('refuses a non-SUDO caller deleting the user of a SUDO account', async () => {
      findAccountByIdService.main.mockResolvedValueOnce(sudoAccount());
      getRolesService.main.mockResolvedValueOnce([sudoRole]);

      await expect(handler.main(USER_ID, buildCaller())).rejects.toMatchObject({
        response: { translation: 'iam.error.insufficientPermissions' },
      });
      expect(deleteByIdService.main).not.toHaveBeenCalled();
      expect(sessionRevoker.revokeAllForAccounts).not.toHaveBeenCalled();
    });

    it('allows a SUDO caller', async () => {
      findAccountByIdService.main.mockResolvedValueOnce(sudoAccount());
      getRolesService.main.mockResolvedValueOnce([sudoRole]);

      await handler.main(USER_ID, buildCaller([IamPermissions.SUDO]));

      expect(deleteByIdService.main).toHaveBeenCalledTimes(1);
    });
  });

  it('strips windowing keys from the client constraint in the guard lookup, keeping where', async () => {
    const constraint = {
      where: { id: { eq: USER_ID } },
      aggregation: { fields: [{ fn: 'count', field: 'id', as: 'value' }] },
      limit: 1,
      offset: 0,
      order: [{ field: 'id', dir: 'asc' }],
    };

    await handler.main(USER_ID, buildCaller(), constraint as never);

    expect(findByIdService.main).toHaveBeenCalledWith(
      USER_ID,
      { where: constraint.where },
      undefined,
    );
  });

  it('hands the delete service the stripped constraint, never aggregation, limit, offset or order', async () => {
    const constraint = {
      where: { id: { eq: USER_ID } },
      aggregation: { fields: [{ fn: 'max', field: 'name', as: 'id' }] },
      limit: 1,
      offset: 0,
      order: [{ field: 'id', dir: 'asc' }],
    };

    await handler.main(USER_ID, buildCaller(), constraint as never);

    expect(deleteByIdService.main).toHaveBeenCalledWith(
      USER_ID,
      { where: constraint.where },
      expect.objectContaining({ repositoryOptions: { transaction: TX } }),
    );
  });
});
