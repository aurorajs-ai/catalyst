// TDD — RED phase for IamAccountProvisionerAdapter
//
// Tests that:
// - provision() forwards input + currentAccount to IamCreateAccountHandler.main,
//   threading repositoryOptions.
// - deprovision() calls IamDeleteUserByIdHandler BEFORE IamDeleteAccountByIdHandler
//   (leaf-first order — IamUser.accountId has no cascade onto IamAccount).
//
// ESM workarounds: mock @api/graphql and @aurorajs.dev packages, mirroring
// iam-bounded-context-writer.adapter.spec.ts / iam-permission-writer.adapter.spec.ts.

jest.mock('@api/graphql', () => ({}));
jest.mock('@aurorajs.dev/core-back', () => ({
  Operator: { eq: 'eq', in: 'in' },
}));
jest.mock('@app/iam/account', () => ({
  IamCreateAccountHandler: class IamCreateAccountHandler {},
  IamDeleteAccountByIdHandler: class IamDeleteAccountByIdHandler {},
}));
jest.mock('@app/iam/user', () => ({
  IamDeleteUserByIdHandler: class IamDeleteUserByIdHandler {},
}));
jest.mock('@bridges/iam/account/ports', () => ({}));

import { IamCreateAccountHandler, IamDeleteAccountByIdHandler } from '@app/iam/account';
import { IamDeleteUserByIdHandler } from '@app/iam/user';
import { Test, TestingModule } from '@nestjs/testing';
import { IamAccountProvisionerAdapter } from './iam-account-provisioner.adapter';

// ─── Test data ───────────────────────────────────────────────────────────────

const ACCOUNT_ID = 'account-uuid-1111';
const USER_ID = 'user-uuid-2222';
const FAKE_TX = Symbol('tx') as any;

const txOptions = {
  transaction: FAKE_TX,
  auditing: null,
};

const currentAccount = { id: 'caller-account-uuid', dPermissions: { all: ['sudo'] } } as any;

// ─── Suite ────────────────────────────────────────────────────────────────────

describe('IamAccountProvisionerAdapter', () => {
  let adapter: IamAccountProvisionerAdapter;

  const createAccountHandler = { main: jest.fn() };
  const deleteUserByIdHandler = { main: jest.fn() };
  const deleteAccountByIdHandler = { main: jest.fn() };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        IamAccountProvisionerAdapter,
        { provide: IamCreateAccountHandler, useValue: createAccountHandler },
        { provide: IamDeleteUserByIdHandler, useValue: deleteUserByIdHandler },
        { provide: IamDeleteAccountByIdHandler, useValue: deleteAccountByIdHandler },
      ],
    }).compile();

    adapter = module.get(IamAccountProvisionerAdapter);
  });

  // ─── provision ──────────────────────────────────────────────────────────────

  describe('provision', () => {
    it('forwards input + currentAccount untouched to IamCreateAccountHandler.main', async () => {
      const input = {
        id: ACCOUNT_ID,
        type: 'USER',
        username: 'contact-user',
        isActive: true,
        clientId: 'client-uuid',
        dApplicationCodes: [],
        dPermissions: {},
        dTenants: [],
        user: { id: 'embedded-user-uuid', name: 'Contact', password: 'hunter2' },
      };
      const hydratedAccount = { id: ACCOUNT_ID, username: 'contact-user' };
      createAccountHandler.main.mockResolvedValue(hydratedAccount);

      const result = await adapter.provision(input as any, currentAccount, txOptions);

      expect(createAccountHandler.main).toHaveBeenCalledTimes(1);
      expect(createAccountHandler.main).toHaveBeenCalledWith(
        input,
        currentAccount,
        expect.any(Object),
      );
      expect(result).toBe(hydratedAccount);
    });

    it('threads the given options as handlerMeta.repositoryOptions (would fail if options are dropped or replaced)', async () => {
      createAccountHandler.main.mockResolvedValue({ id: ACCOUNT_ID });

      await adapter.provision({ id: ACCOUNT_ID } as any, currentAccount, txOptions);

      expect(createAccountHandler.main).toHaveBeenCalledWith(
        expect.anything(),
        expect.anything(),
        expect.objectContaining({ repositoryOptions: txOptions }),
      );
    });

    it('threads process.env.TZ as handlerMeta.timezone', async () => {
      const previousTz = process.env.TZ;
      process.env.TZ = 'Europe/Madrid';
      createAccountHandler.main.mockResolvedValue({ id: ACCOUNT_ID });

      try {
        await adapter.provision({ id: ACCOUNT_ID } as any, currentAccount, txOptions);

        expect(createAccountHandler.main).toHaveBeenCalledWith(
          expect.anything(),
          expect.anything(),
          expect.objectContaining({ timezone: 'Europe/Madrid' }),
        );
      } finally {
        process.env.TZ = previousTz;
      }
    });
  });

  // ─── deprovision ────────────────────────────────────────────────────────────

  describe('deprovision', () => {
    it('deletes the user BEFORE the account (leaf-first — FK has no cascade)', async () => {
      const callOrder: string[] = [];

      deleteUserByIdHandler.main.mockImplementation(async () => {
        callOrder.push('deleteUser');
      });
      deleteAccountByIdHandler.main.mockImplementation(async () => {
        callOrder.push('deleteAccount');
      });

      await adapter.deprovision(ACCOUNT_ID, USER_ID, txOptions);

      expect(callOrder).toEqual(['deleteUser', 'deleteAccount']);
    });

    it('deletes the user by userId and threads repositoryOptions', async () => {
      deleteUserByIdHandler.main.mockResolvedValue(undefined);
      deleteAccountByIdHandler.main.mockResolvedValue(undefined);

      await adapter.deprovision(ACCOUNT_ID, USER_ID, txOptions);

      expect(deleteUserByIdHandler.main).toHaveBeenCalledWith(
        USER_ID,
        undefined,
        expect.objectContaining({ repositoryOptions: txOptions }),
      );
    });

    it('deletes the account by accountId and threads repositoryOptions', async () => {
      deleteUserByIdHandler.main.mockResolvedValue(undefined);
      deleteAccountByIdHandler.main.mockResolvedValue(undefined);

      await adapter.deprovision(ACCOUNT_ID, USER_ID, txOptions);

      expect(deleteAccountByIdHandler.main).toHaveBeenCalledWith(
        ACCOUNT_ID,
        undefined,
        expect.objectContaining({ repositoryOptions: txOptions }),
      );
    });
  });

  // ─── type conformance ───────────────────────────────────────────────────────

  describe('type conformance', () => {
    it('adapter implements IIamAccountProvisioner contract (provision/deprovision present)', () => {
      expect(typeof adapter.provision).toBe('function');
      expect(typeof adapter.deprovision).toBe('function');
    });
  });
});
