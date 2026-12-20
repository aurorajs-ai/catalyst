import { IamAccount } from '@api/graphql.js';
import { IamDeleteAccountByIdService, IamFindAccountByIdService } from '@app/iam/account/index.js';
import { IamGetRolesService } from '@app/iam/role/index.js';
import { IamPermissions } from '@app/iam/shared/index.js';
import { NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Test, TestingModule } from '@nestjs/testing';
import type { Mock } from 'vitest';
import { IamDeleteAccountByIdHandler } from './iam-delete-account-by-id.handler.js';

const ACCOUNT_ID = 'a1111111-a111-4111-8111-111111111111';

const buildAccount = (overrides: Partial<IamAccount> = {}): IamAccount =>
  ({
    id: ACCOUNT_ID,
    ...overrides,
  }) as unknown as IamAccount;

const buildCaller = (permissions: string[] = [IamPermissions.SUDO]): IamAccount =>
  ({
    id: 'd0000000-0000-4000-8000-000000000000',
    dPermissions: { all: permissions },
  }) as unknown as IamAccount;

describe('IamDeleteAccountByIdHandler', () => {
  let handler: IamDeleteAccountByIdHandler;
  let deleteByIdService: { main: Mock };
  let findByIdService: { main: Mock };
  let getRolesService: { main: Mock };
  let eventEmitter: { emit: Mock };

  beforeEach(async () => {
    deleteByIdService = { main: vi.fn().mockResolvedValue(undefined) };
    findByIdService = { main: vi.fn().mockResolvedValue(buildAccount()) };
    getRolesService = { main: vi.fn().mockResolvedValue([]) };
    eventEmitter = { emit: vi.fn() };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        IamDeleteAccountByIdHandler,
        { provide: EventEmitter2, useValue: eventEmitter },
        { provide: IamDeleteAccountByIdService, useValue: deleteByIdService },
        { provide: IamFindAccountByIdService, useValue: findByIdService },
        { provide: IamGetRolesService, useValue: getRolesService },
      ],
    }).compile();

    handler = module.get<IamDeleteAccountByIdHandler>(IamDeleteAccountByIdHandler);
  });

  it('throws NotFoundException when the account does not exist', async () => {
    findByIdService.main.mockResolvedValueOnce(null);

    await expect(handler.main(ACCOUNT_ID, buildCaller())).rejects.toBeInstanceOf(NotFoundException);
    expect(deleteByIdService.main).not.toHaveBeenCalled();
  });

  it('deletes and returns the account when it exists and is not managed', async () => {
    const result = await handler.main(ACCOUNT_ID, buildCaller());

    expect(deleteByIdService.main).toHaveBeenCalledTimes(1);
    expect(result).toEqual(buildAccount());
  });

  describe('SUDO target protection (T-305)', () => {
    const ROLE_SUDO = 'r5555555-r555-4555-8555-555555555555';
    const ROLE_PLAIN = 'r6666666-r666-4666-8666-666666666666';
    const sudoRole = () => ({ id: ROLE_SUDO, permissions: [{ name: IamPermissions.SUDO }] });
    // The guard reads the target's LIVE roles: the stored `dPermissions` snapshot lags role edits.
    const sudoTarget = () =>
      buildAccount({
        roles: [{ id: ROLE_SUDO }],
        dPermissions: { all: ['p1'] },
      } as unknown as Partial<IamAccount>);

    const txHandlerMeta = { timezone: 'UTC', repositoryOptions: { transaction: {} } } as never;

    it('rejects a non-SUDO caller deleting an account whose roles grant SUDO and deletes nothing', async () => {
      findByIdService.main.mockResolvedValueOnce(sudoTarget());
      getRolesService.main.mockResolvedValueOnce([sudoRole()]);

      await expect(
        handler.main(ACCOUNT_ID, buildCaller(['iam.account.delete']), undefined, txHandlerMeta),
      ).rejects.toMatchObject({
        response: { statusCode: 401, translation: 'iam.error.insufficientPermissions' },
      });
      // The read joins the caller's transaction: outside it, it would ask the pool for a 2nd connection.
      expect(getRolesService.main).toHaveBeenCalledWith(
        { where: { id: { in: [ROLE_SUDO] } }, relations: { permissions: true } },
        undefined,
        txHandlerMeta,
      );
      expect(deleteByIdService.main).not.toHaveBeenCalled();
    });

    it('rejects an undefined caller deleting a SUDO-role account (fail-closed)', async () => {
      findByIdService.main.mockResolvedValueOnce(sudoTarget());
      getRolesService.main.mockResolvedValueOnce([sudoRole()]);

      await expect(handler.main(ACCOUNT_ID, undefined)).rejects.toMatchObject({
        response: { translation: 'iam.error.insufficientPermissions' },
      });
      expect(deleteByIdService.main).not.toHaveBeenCalled();
    });

    it('allows a SUDO caller to delete a SUDO-role account', async () => {
      findByIdService.main.mockResolvedValueOnce(sudoTarget());
      getRolesService.main.mockResolvedValueOnce([sudoRole()]);

      await handler.main(ACCOUNT_ID, buildCaller());

      expect(deleteByIdService.main).toHaveBeenCalledTimes(1);
    });

    it('allows a non-SUDO caller to delete an account whose roles do not grant SUDO', async () => {
      findByIdService.main.mockResolvedValueOnce(
        buildAccount({ roles: [{ id: ROLE_PLAIN }] } as unknown as Partial<IamAccount>),
      );
      getRolesService.main.mockResolvedValueOnce([
        { id: ROLE_PLAIN, permissions: [{ name: 'p1' }] },
      ]);

      await handler.main(ACCOUNT_ID, buildCaller(['iam.account.delete']));

      expect(deleteByIdService.main).toHaveBeenCalledTimes(1);
    });

    it('allows a non-SUDO caller when the stored dPermissions still says SUDO but the roles no longer grant it', async () => {
      findByIdService.main.mockResolvedValueOnce(
        buildAccount({
          roles: [{ id: ROLE_PLAIN }],
          dPermissions: { all: [IamPermissions.SUDO] },
        } as unknown as Partial<IamAccount>),
      );
      getRolesService.main.mockResolvedValueOnce([
        { id: ROLE_PLAIN, permissions: [{ name: 'p1' }] },
      ]);

      await handler.main(ACCOUNT_ID, buildCaller(['iam.account.delete']));

      expect(deleteByIdService.main).toHaveBeenCalledTimes(1);
    });

    it('does not query roles when the target has none', async () => {
      await handler.main(ACCOUNT_ID, buildCaller(['iam.account.delete']));

      expect(getRolesService.main).not.toHaveBeenCalled();
      expect(deleteByIdService.main).toHaveBeenCalledTimes(1);
    });
  });

  it('hands the delete service the stripped constraint, never aggregation, limit, offset or order (T-510)', async () => {
    const constraint = {
      where: { code: { eq: 'x' } },
      aggregation: { fields: [{ fn: 'max', field: 'code', as: 'id' }] },
      limit: 1,
      offset: 0,
      order: [{ field: 'id', dir: 'asc' }],
    };

    await handler.main(ACCOUNT_ID, buildCaller(), constraint as never);

    expect(deleteByIdService.main).toHaveBeenCalledWith(
      ACCOUNT_ID,
      { where: constraint.where },
      undefined,
    );
  });

  describe('account with a user (T-510)', () => {
    const accountWithUser = () =>
      buildAccount({
        user: { id: 'u1111111-u111-4111-8111-111111111111' },
      } as unknown as Partial<IamAccount>);

    it('refuses with a 409 and deletes nothing when the account still has a user', async () => {
      findByIdService.main.mockResolvedValueOnce(accountWithUser());

      await expect(handler.main(ACCOUNT_ID, buildCaller())).rejects.toMatchObject({
        status: 409,
        response: { statusCode: 409, translation: 'iam.error.accountHasUser' },
      });
      expect(deleteByIdService.main).not.toHaveBeenCalled();
    });

    it('reads the user inside the caller transaction, in the same find as the roles', async () => {
      const txHandlerMeta = { timezone: 'UTC', repositoryOptions: { transaction: {} } } as never;

      await handler.main(ACCOUNT_ID, buildCaller(), undefined, txHandlerMeta);

      expect(findByIdService.main).toHaveBeenCalledWith(
        ACCOUNT_ID,
        { relations: { roles: true, user: true } },
        txHandlerMeta,
      );
    });

    it('ignores a client constraint that tries to hide the user relation', async () => {
      findByIdService.main.mockResolvedValueOnce(accountWithUser());

      await expect(
        handler.main(ACCOUNT_ID, buildCaller(), { relations: { user: false } } as never),
      ).rejects.toMatchObject({ response: { translation: 'iam.error.accountHasUser' } });
      expect(findByIdService.main).toHaveBeenCalledWith(
        ACCOUNT_ID,
        { relations: { roles: true, user: true } },
        undefined,
      );
    });

    it('keeps the managed-record rejection ahead of the user guard', async () => {
      findByIdService.main.mockResolvedValueOnce(
        buildAccount({
          managedBy: 'business-partner-portal',
          user: { id: 'u1' },
        } as unknown as Partial<IamAccount>),
      );

      await expect(handler.main(ACCOUNT_ID, buildCaller())).rejects.toMatchObject({
        response: { translation: 'iam.error.managedRecordLocked' },
      });
    });
  });

  describe('managed record guard (T-201 design D3)', () => {
    it('rejects a delete on a managed record when the caller declares NO identity', async () => {
      findByIdService.main.mockResolvedValueOnce(
        buildAccount({ managedBy: 'business-partner-portal' } as Partial<IamAccount>),
      );

      await expect(handler.main(ACCOUNT_ID, buildCaller())).rejects.toMatchObject({
        response: {
          translation: 'iam.error.managedRecordLocked',
          placeholders: { managedBy: 'business-partner-portal' },
        },
      });
      expect(deleteByIdService.main).not.toHaveBeenCalled();
    });

    it('rejects a delete on a managed record when the caller declares a DIFFERENT identity', async () => {
      findByIdService.main.mockResolvedValueOnce(
        buildAccount({ managedBy: 'business-partner-portal' } as Partial<IamAccount>),
      );

      await expect(
        handler.main(ACCOUNT_ID, buildCaller(), undefined, {
          timezone: 'UTC',
          meta: { managedBy: 'other-module' },
        }),
      ).rejects.toMatchObject({
        response: { translation: 'iam.error.managedRecordLocked' },
      });
      expect(deleteByIdService.main).not.toHaveBeenCalled();
    });

    it('proceeds when the caller declares the SAME identity as the managed record', async () => {
      findByIdService.main.mockResolvedValueOnce(
        buildAccount({ managedBy: 'business-partner-portal' } as Partial<IamAccount>),
      );

      await handler.main(ACCOUNT_ID, buildCaller(), undefined, {
        timezone: 'UTC',
        meta: { managedBy: 'business-partner-portal' },
      });

      expect(deleteByIdService.main).toHaveBeenCalledTimes(1);
    });

    it('proceeds when the record has managedBy = null, regardless of caller identity', async () => {
      findByIdService.main.mockResolvedValueOnce(
        buildAccount({ managedBy: null } as Partial<IamAccount>),
      );

      await handler.main(ACCOUNT_ID, buildCaller());

      expect(deleteByIdService.main).toHaveBeenCalledTimes(1);
    });

    it('strips aggregation/limit/offset/order from the constraint before the guard lookup, keeping where (T-201 CRITICAL)', async () => {
      const constraint = {
        where: { tenantId: { eq: 'tenant-1' } },
        relations: { role: true },
        aggregation: { fields: [{ fn: 'count', field: 'id', as: 'value' }] },
        limit: 1,
        offset: 0,
        order: [{ field: 'id', dir: 'asc' }],
      };

      await handler.main(ACCOUNT_ID, buildCaller(), constraint as never);

      expect(findByIdService.main).toHaveBeenCalledWith(
        ACCOUNT_ID,
        {
          where: constraint.where,
          relations: { ...constraint.relations, roles: true, user: true },
        },
        undefined,
      );
    });
  });
});
