// TDD — RED phase for IamAccountProvisionerAdapter
//
// Tests that:
// - provision() forwards input + currentAccount to IamCreateAccountHandler.main,
//   threading repositoryOptions.
// - deprovision() calls IamDeleteUserByIdHandler BEFORE IamDeleteAccountByIdHandler
//   (leaf-first order — IamUser.accountId has no cascade onto IamAccount).
// - every method forwards its new `managedBy` argument as `handlerMeta.meta.managedBy`
//   to each handler it calls (T-201 design D6) — including BOTH deletes of deprovision.
//
// Mock the generated @api/graphql barrel (4000+ lines) so this unit test does not
// pay the cost of loading its full generated surface, mirroring
// iam-bounded-context-writer.adapter.spec.ts / iam-permission-writer.adapter.spec.ts.

vi.mock('@api/graphql.js', () => ({}));
vi.mock('@aurorajs.dev/core-back', () => ({
  Operator: { eq: 'eq', in: 'in' },
}));
vi.mock('@app/iam/account/index.js', () => ({
  IamCreateAccountHandler: class IamCreateAccountHandler {},
  IamDeleteAccountByIdHandler: class IamDeleteAccountByIdHandler {},
  IamUpdateAccountByIdHandler: class IamUpdateAccountByIdHandler {},
}));
vi.mock('@app/iam/user/index.js', () => ({
  IamDeleteUserByIdHandler: class IamDeleteUserByIdHandler {},
}));
vi.mock('@bridges/iam/account/ports/index.js', () => ({}));

import {
  IamCreateAccountHandler,
  IamDeleteAccountByIdHandler,
  IamUpdateAccountByIdHandler,
} from '@app/iam/account/index.js';
import { IamDeleteUserByIdHandler } from '@app/iam/user/index.js';
import { Test, TestingModule } from '@nestjs/testing';
import { IamAccountProvisionerAdapter } from './iam-account-provisioner.adapter.js';

// ─── Test data ───────────────────────────────────────────────────────────────

const ACCOUNT_ID = 'account-uuid-1111';
const USER_ID = 'user-uuid-2222';
const FAKE_TX = Symbol('tx') as any;
const MANAGED_BY = 'test-consumer'; // any caller identity — the adapter is consumer-agnostic

const txOptions = {
  transaction: FAKE_TX,
};

const currentAccount = { id: 'caller-account-uuid', dPermissions: { all: ['sudo'] } } as any;

// ─── Suite ────────────────────────────────────────────────────────────────────

describe('IamAccountProvisionerAdapter', () => {
  let adapter: IamAccountProvisionerAdapter;

  const createAccountHandler = { main: vi.fn() };
  const deleteUserByIdHandler = { main: vi.fn() };
  const deleteAccountByIdHandler = { main: vi.fn() };
  const updateAccountByIdHandler = { main: vi.fn() };

  beforeEach(async () => {
    vi.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        IamAccountProvisionerAdapter,
        { provide: IamCreateAccountHandler, useValue: createAccountHandler },
        { provide: IamDeleteUserByIdHandler, useValue: deleteUserByIdHandler },
        { provide: IamDeleteAccountByIdHandler, useValue: deleteAccountByIdHandler },
        { provide: IamUpdateAccountByIdHandler, useValue: updateAccountByIdHandler },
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
        user: { id: 'embedded-user-uuid', name: 'Contact', password: 'hunter2' },
      };
      const hydratedAccount = { id: ACCOUNT_ID, username: 'contact-user' };
      createAccountHandler.main.mockResolvedValue(hydratedAccount);

      const result = await adapter.provision(input as any, currentAccount, txOptions, MANAGED_BY);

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

      await adapter.provision({ id: ACCOUNT_ID } as any, currentAccount, txOptions, MANAGED_BY);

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
        await adapter.provision({ id: ACCOUNT_ID } as any, currentAccount, txOptions, MANAGED_BY);

        expect(createAccountHandler.main).toHaveBeenCalledWith(
          expect.anything(),
          expect.anything(),
          expect.objectContaining({ timezone: 'Europe/Madrid' }),
        );
      } finally {
        process.env.TZ = previousTz;
      }
    });

    it('forwards managedBy as handlerMeta.meta.managedBy (T-201 design D6)', async () => {
      createAccountHandler.main.mockResolvedValue({ id: ACCOUNT_ID });

      await adapter.provision({ id: ACCOUNT_ID } as any, currentAccount, txOptions, MANAGED_BY);

      expect(createAccountHandler.main).toHaveBeenCalledWith(
        expect.anything(),
        expect.anything(),
        expect.objectContaining({ meta: { managedBy: MANAGED_BY } }),
      );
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

      await adapter.deprovision(ACCOUNT_ID, USER_ID, txOptions, MANAGED_BY);

      expect(callOrder).toEqual(['deleteUser', 'deleteAccount']);
    });

    it('deletes the user by userId and threads repositoryOptions', async () => {
      deleteUserByIdHandler.main.mockResolvedValue(undefined);
      deleteAccountByIdHandler.main.mockResolvedValue(undefined);

      await adapter.deprovision(ACCOUNT_ID, USER_ID, txOptions, MANAGED_BY);

      expect(deleteUserByIdHandler.main).toHaveBeenCalledWith(
        USER_ID,
        undefined,
        undefined,
        expect.objectContaining({ repositoryOptions: txOptions }),
      );
    });

    it('deletes the account by accountId and threads repositoryOptions', async () => {
      deleteUserByIdHandler.main.mockResolvedValue(undefined);
      deleteAccountByIdHandler.main.mockResolvedValue(undefined);

      await adapter.deprovision(ACCOUNT_ID, USER_ID, txOptions, MANAGED_BY);

      expect(deleteAccountByIdHandler.main).toHaveBeenCalledWith(
        ACCOUNT_ID,
        undefined,
        undefined,
        expect.objectContaining({ repositoryOptions: txOptions }),
      );
    });

    it('forwards managedBy as handlerMeta.meta.managedBy to BOTH deletes (T-201 design D6)', async () => {
      deleteUserByIdHandler.main.mockResolvedValue(undefined);
      deleteAccountByIdHandler.main.mockResolvedValue(undefined);

      await adapter.deprovision(ACCOUNT_ID, USER_ID, txOptions, MANAGED_BY);

      expect(deleteUserByIdHandler.main).toHaveBeenCalledWith(
        USER_ID,
        undefined,
        undefined,
        expect.objectContaining({ meta: { managedBy: MANAGED_BY } }),
      );
      expect(deleteAccountByIdHandler.main).toHaveBeenCalledWith(
        ACCOUNT_ID,
        undefined,
        undefined,
        expect.objectContaining({ meta: { managedBy: MANAGED_BY } }),
      );
    });
  });

  // ─── syncAccount (judgment-day follow-up: true→true was a no-op) ───────────

  describe('syncAccount', () => {
    it('forwards name/surname to IamUpdateAccountByIdHandler.main as a nested user update', async () => {
      updateAccountByIdHandler.main.mockResolvedValue(undefined);

      await adapter.syncAccount(
        ACCOUNT_ID,
        { name: 'Ada', surname: 'Lovelace' },
        currentAccount,
        txOptions,
        MANAGED_BY,
      );

      expect(updateAccountByIdHandler.main).toHaveBeenCalledTimes(1);
      const [payload, calledCurrentAccount] = updateAccountByIdHandler.main.mock.calls[0];
      expect(payload.id).toBe(ACCOUNT_ID);
      expect(payload.user).toMatchObject({ name: 'Ada', surname: 'Lovelace' });
      expect(payload.user.password).toBeUndefined();
      expect(calledCurrentAccount).toBe(currentAccount);
    });

    it('forwards email AND sets username to the SAME value — mirrors how provision() derives username from email', async () => {
      updateAccountByIdHandler.main.mockResolvedValue(undefined);

      await adapter.syncAccount(
        ACCOUNT_ID,
        { email: 'ada@example.com' },
        currentAccount,
        txOptions,
        MANAGED_BY,
      );

      const [payload] = updateAccountByIdHandler.main.mock.calls[0];
      expect(payload.email).toBe('ada@example.com');
      expect(payload.username).toBe('ada@example.com');
    });

    it('includes password in the nested user update ONLY when a non-empty password is supplied', async () => {
      updateAccountByIdHandler.main.mockResolvedValue(undefined);

      await adapter.syncAccount(
        ACCOUNT_ID,
        { name: 'Ada', password: 'newpass' },
        currentAccount,
        txOptions,
        MANAGED_BY,
      );

      const [payload] = updateAccountByIdHandler.main.mock.calls[0];
      expect(payload.user.password).toBe('newpass');
    });

    it('omits password from the nested user update when NOT supplied — would fail if password leaked as undefined/empty', async () => {
      updateAccountByIdHandler.main.mockResolvedValue(undefined);

      await adapter.syncAccount(ACCOUNT_ID, { name: 'Ada' }, currentAccount, txOptions, MANAGED_BY);

      const [payload] = updateAccountByIdHandler.main.mock.calls[0];
      expect(payload.user).not.toHaveProperty('password');
    });

    it('threads the given options as handlerMeta.repositoryOptions', async () => {
      updateAccountByIdHandler.main.mockResolvedValue(undefined);

      await adapter.syncAccount(ACCOUNT_ID, { name: 'Ada' }, currentAccount, txOptions, MANAGED_BY);

      expect(updateAccountByIdHandler.main).toHaveBeenCalledWith(
        expect.anything(),
        expect.anything(),
        undefined,
        expect.objectContaining({ repositoryOptions: txOptions }),
      );
    });

    it('forwards managedBy as handlerMeta.meta.managedBy (T-201 design D6)', async () => {
      updateAccountByIdHandler.main.mockResolvedValue(undefined);

      await adapter.syncAccount(ACCOUNT_ID, { name: 'Ada' }, currentAccount, txOptions, MANAGED_BY);

      expect(updateAccountByIdHandler.main).toHaveBeenCalledWith(
        expect.anything(),
        expect.anything(),
        undefined,
        expect.objectContaining({ meta: { managedBy: MANAGED_BY } }),
      );
    });

    it('sets tenantIds to the account direct membership when attrs.tenantId is supplied — a moved contact must re-tenant, not keep the former partner tenant', async () => {
      updateAccountByIdHandler.main.mockResolvedValue(undefined);

      await adapter.syncAccount(
        ACCOUNT_ID,
        { tenantId: 'tenant-uuid-new' },
        currentAccount,
        txOptions,
        MANAGED_BY,
      );

      const [payload] = updateAccountByIdHandler.main.mock.calls[0];
      expect(payload.tenantIds).toEqual(['tenant-uuid-new']);
    });

    it('omits tenantIds entirely when attrs.tenantId is NOT supplied — would fail if an unrelated sync touched membership', async () => {
      updateAccountByIdHandler.main.mockResolvedValue(undefined);

      await adapter.syncAccount(ACCOUNT_ID, { name: 'Ada' }, currentAccount, txOptions, MANAGED_BY);

      const [payload] = updateAccountByIdHandler.main.mock.calls[0];
      expect(payload).not.toHaveProperty('tenantIds');
    });
  });

  // ─── type conformance ───────────────────────────────────────────────────────

  describe('type conformance', () => {
    it('adapter implements IIamAccountProvisioner contract (provision/syncAccount/deprovision present)', () => {
      expect(typeof adapter.provision).toBe('function');
      expect(typeof adapter.syncAccount).toBe('function');
      expect(typeof adapter.deprovision).toBe('function');
    });
  });
});
