// TDD — RED phase for IamTenantWriterAdapter
//
// Tests that each method forwards to the correct iam tenant handler with the
// threaded RepositoryOptions (including transaction). Mirrors
// tools-key-value-seeder.adapter.spec.ts (forward + threading assertions) and
// the ESM-mock scaffolding from iam-bounded-context-writer.adapter.spec.ts.
//
// Also tests that each method forwards its new `managedBy` argument as
// `handlerMeta.meta.managedBy` (T-201 design D6).

vi.mock('@api/graphql.js', () => ({}));
vi.mock('@aurorajs.dev/core-back', () => ({
  Operator: { eq: 'eq', in: 'in' },
}));
vi.mock('@app/iam/tenant/index.js', () => ({
  IamCreateTenantHandler: class IamCreateTenantHandler {},
  IamUpdateTenantByIdHandler: class IamUpdateTenantByIdHandler {},
  IamDeleteTenantByIdHandler: class IamDeleteTenantByIdHandler {},
}));
vi.mock('@bridges/iam/tenant/ports/index.js', () => ({}));

import {
  IamCreateTenantHandler,
  IamDeleteTenantByIdHandler,
  IamUpdateTenantByIdHandler,
} from '@app/iam/tenant/index.js';
import { Test, TestingModule } from '@nestjs/testing';
import { IamTenantWriterAdapter } from './iam-tenant-writer.adapter.js';

// ─── Test data ───────────────────────────────────────────────────────────────

const TENANT_ID = 'tenant-uuid-1111';
const PARENT_ID = 'tenant-uuid-parent';
const FAKE_TX = Symbol('tx') as any;
const MANAGED_BY = 'test-consumer'; // any caller identity — the adapter is consumer-agnostic

const txOptions = {
  transaction: FAKE_TX,
  auditing: null,
};

// ─── Suite ────────────────────────────────────────────────────────────────────

describe('IamTenantWriterAdapter', () => {
  let adapter: IamTenantWriterAdapter;

  const createHandler = { main: vi.fn() };
  const updateByIdHandler = { main: vi.fn() };
  const deleteByIdHandler = { main: vi.fn() };

  beforeEach(async () => {
    vi.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        IamTenantWriterAdapter,
        { provide: IamCreateTenantHandler, useValue: createHandler },
        { provide: IamUpdateTenantByIdHandler, useValue: updateByIdHandler },
        { provide: IamDeleteTenantByIdHandler, useValue: deleteByIdHandler },
      ],
    }).compile();

    adapter = module.get(IamTenantWriterAdapter);
  });

  // ─── create ────────────────────────────────────────────────────────────────

  describe('create', () => {
    it('forwards the input untouched to IamCreateTenantHandler.main', async () => {
      createHandler.main.mockResolvedValue(undefined);

      const input = { id: TENANT_ID, parentId: PARENT_ID, name: 'Acme Corp', isActive: true };
      await adapter.create(input as any, txOptions, MANAGED_BY);

      expect(createHandler.main).toHaveBeenCalledTimes(1);
      expect(createHandler.main).toHaveBeenCalledWith(input, undefined, expect.any(Object));
    });

    it('threads the given options as handlerMeta.repositoryOptions (would fail if options are dropped or replaced)', async () => {
      createHandler.main.mockResolvedValue(undefined);

      await adapter.create(
        { id: TENANT_ID, parentId: PARENT_ID, name: 'Acme Corp', isActive: true } as any,
        txOptions,
        MANAGED_BY,
      );

      expect(createHandler.main).toHaveBeenCalledWith(
        expect.anything(),
        undefined,
        expect.objectContaining({ repositoryOptions: txOptions }),
      );
    });

    it('threads process.env.TZ as handlerMeta.timezone (would fail if the timezone stops propagating)', async () => {
      const previousTz = process.env.TZ;
      process.env.TZ = 'Europe/Madrid';
      createHandler.main.mockResolvedValue(undefined);

      try {
        await adapter.create(
          { id: TENANT_ID, parentId: PARENT_ID, name: 'Acme Corp', isActive: true } as any,
          txOptions,
          MANAGED_BY,
        );

        expect(createHandler.main).toHaveBeenCalledWith(
          expect.anything(),
          undefined,
          expect.objectContaining({ timezone: 'Europe/Madrid' }),
        );
      } finally {
        process.env.TZ = previousTz;
      }
    });

    it('forwards managedBy as handlerMeta.meta.managedBy (T-201 design D6)', async () => {
      createHandler.main.mockResolvedValue(undefined);

      await adapter.create(
        { id: TENANT_ID, parentId: PARENT_ID, name: 'Acme Corp', isActive: true } as any,
        txOptions,
        MANAGED_BY,
      );

      expect(createHandler.main).toHaveBeenCalledWith(
        expect.anything(),
        undefined,
        expect.objectContaining({ meta: { managedBy: MANAGED_BY } }),
      );
    });
  });

  // ─── update ────────────────────────────────────────────────────────────────

  describe('update', () => {
    it('forwards id + name + code + isActive to IamUpdateTenantByIdHandler.main, threading repositoryOptions', async () => {
      updateByIdHandler.main.mockResolvedValue(undefined);

      await adapter.update(
        TENANT_ID,
        { name: 'Renamed Corp', code: 'RENAMED', isActive: false },
        txOptions,
        MANAGED_BY,
      );

      expect(updateByIdHandler.main).toHaveBeenCalledTimes(1);
      expect(updateByIdHandler.main).toHaveBeenCalledWith(
        { id: TENANT_ID, name: 'Renamed Corp', code: 'RENAMED', isActive: false },
        undefined,
        undefined,
        expect.objectContaining({ repositoryOptions: txOptions }),
      );
    });

    it('forwards partial attrs as-is (e.g. only code changing) — would fail if the adapter injected missing keys', async () => {
      updateByIdHandler.main.mockResolvedValue(undefined);

      await adapter.update(TENANT_ID, { code: 'NEWCODE' } as any, txOptions, MANAGED_BY);

      expect(updateByIdHandler.main).toHaveBeenCalledWith(
        { id: TENANT_ID, code: 'NEWCODE' },
        undefined,
        undefined,
        expect.objectContaining({ repositoryOptions: txOptions }),
      );
    });

    it('forwards managedBy as handlerMeta.meta.managedBy (T-201 design D6)', async () => {
      updateByIdHandler.main.mockResolvedValue(undefined);

      await adapter.update(TENANT_ID, { code: 'NEWCODE' } as any, txOptions, MANAGED_BY);

      expect(updateByIdHandler.main).toHaveBeenCalledWith(
        expect.anything(),
        undefined,
        undefined,
        expect.objectContaining({ meta: { managedBy: MANAGED_BY } }),
      );
    });
  });

  // ─── deleteById ─────────────────────────────────────────────────────────────

  describe('deleteById', () => {
    it('forwards id to IamDeleteTenantByIdHandler.main, threading repositoryOptions', async () => {
      deleteByIdHandler.main.mockResolvedValue(undefined);

      await adapter.deleteById(TENANT_ID, txOptions, MANAGED_BY);

      expect(deleteByIdHandler.main).toHaveBeenCalledTimes(1);
      expect(deleteByIdHandler.main).toHaveBeenCalledWith(
        TENANT_ID,
        undefined,
        expect.objectContaining({ repositoryOptions: txOptions }),
      );
    });

    it('forwards managedBy as handlerMeta.meta.managedBy (T-201 design D6)', async () => {
      deleteByIdHandler.main.mockResolvedValue(undefined);

      await adapter.deleteById(TENANT_ID, txOptions, MANAGED_BY);

      expect(deleteByIdHandler.main).toHaveBeenCalledWith(
        TENANT_ID,
        undefined,
        expect.objectContaining({ meta: { managedBy: MANAGED_BY } }),
      );
    });
  });

  // ─── type conformance ───────────────────────────────────────────────────────

  describe('type conformance', () => {
    it('adapter implements IIamTenantWriter contract (create/update/deleteById present)', () => {
      expect(typeof adapter.create).toBe('function');
      expect(typeof adapter.update).toBe('function');
      expect(typeof adapter.deleteById).toBe('function');
    });
  });
});
