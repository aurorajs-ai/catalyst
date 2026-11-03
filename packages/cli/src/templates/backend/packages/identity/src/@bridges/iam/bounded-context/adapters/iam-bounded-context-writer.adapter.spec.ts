// TDD — RED phase for IamBoundedContextWriterAdapter
//
// Tests that each method calls the correct iam bounded-context services with
// the threaded RepositoryOptions (including transaction).
//
// Mock the generated @api/graphql barrel (4000+ lines) so this unit test does not
// pay the cost of loading its full generated surface.

vi.mock('@api/graphql.js', () => ({}));
vi.mock('@aurorajs.dev/core-back', () => ({
  Operator: { eq: 'eq', in: 'in' },
}));
vi.mock('@app/iam/bounded-context/index.js', () => ({
  IamCreateBoundedContextsService: class IamCreateBoundedContextsService {},
  IamFindBoundedContextService: class IamFindBoundedContextService {},
  IamDeleteBoundedContextByIdService: class IamDeleteBoundedContextByIdService {},
}));
vi.mock('@bridges/iam/bounded-context/ports/index.js', () => ({}));

import {
  IamCreateBoundedContextsService,
  IamDeleteBoundedContextByIdService,
  IamFindBoundedContextService,
} from '@app/iam/bounded-context/index.js';
import { Test, TestingModule } from '@nestjs/testing';
import { IamBoundedContextWriterAdapter } from './iam-bounded-context-writer.adapter.js';

// ─── Test data ───────────────────────────────────────────────────────────────

const BC_ID = 'bc-uuid-1111';
const BC_NAME = 'my-app';
const FAKE_TX = Symbol('tx') as any;

const txOptions = {
  transaction: FAKE_TX,
  auditing: null,
};

// ─── Suite ────────────────────────────────────────────────────────────────────

describe('IamBoundedContextWriterAdapter', () => {
  let adapter: IamBoundedContextWriterAdapter;

  const createService = { main: vi.fn() };
  const findService = { main: vi.fn() };
  const deleteByIdService = { main: vi.fn() };

  beforeEach(async () => {
    vi.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        IamBoundedContextWriterAdapter,
        { provide: IamCreateBoundedContextsService, useValue: createService },
        { provide: IamFindBoundedContextService, useValue: findService },
        { provide: IamDeleteBoundedContextByIdService, useValue: deleteByIdService },
      ],
    }).compile();

    adapter = module.get(IamBoundedContextWriterAdapter);
  });

  // ─── createForApp ──────────────────────────────────────────────────────────

  describe('createForApp', () => {
    it('calls IamCreateBoundedContextsService.main with a single-item array and the repositoryOptions', async () => {
      createService.main.mockResolvedValue(undefined);

      await adapter.createForApp(
        { id: BC_ID, name: BC_NAME, root: BC_NAME, sort: 99, isActive: true },
        txOptions,
      );

      expect(createService.main).toHaveBeenCalledTimes(1);
      expect(createService.main).toHaveBeenCalledWith(
        [expect.objectContaining({ id: BC_ID, name: BC_NAME, root: BC_NAME, isActive: true })],
        expect.objectContaining({
          repositoryOptions: expect.objectContaining({ transaction: FAKE_TX }),
        }),
      );
    });
  });

  // ─── findIdByName ──────────────────────────────────────────────────────────

  describe('findIdByName', () => {
    it('calls IamFindBoundedContextService.main with a where:name query and returns the id when found', async () => {
      findService.main.mockResolvedValue({ id: BC_ID, name: BC_NAME });

      const result = await adapter.findIdByName(BC_NAME, txOptions);

      expect(findService.main).toHaveBeenCalledWith(
        { where: { name: { eq: BC_NAME } } },
        undefined,
        expect.objectContaining({
          repositoryOptions: expect.objectContaining({ transaction: FAKE_TX }),
        }),
      );
      expect(result).toBe(BC_ID);
    });

    it('returns null when the bounded context is not found', async () => {
      findService.main.mockResolvedValue(null);

      const result = await adapter.findIdByName('nonexistent', txOptions);

      expect(result).toBeNull();
    });
  });

  // ─── deleteByName ──────────────────────────────────────────────────────────

  describe('deleteByName', () => {
    it('looks up by name then deletes by id, threading the transaction', async () => {
      findService.main.mockResolvedValue({ id: BC_ID, name: BC_NAME });
      deleteByIdService.main.mockResolvedValue(undefined);

      await adapter.deleteByName(BC_NAME, txOptions);

      expect(findService.main).toHaveBeenCalledWith(
        { where: { name: { eq: BC_NAME } } },
        undefined,
        expect.objectContaining({
          repositoryOptions: expect.objectContaining({ transaction: FAKE_TX }),
        }),
      );
      expect(deleteByIdService.main).toHaveBeenCalledWith(
        BC_ID,
        undefined,
        expect.objectContaining({
          repositoryOptions: expect.objectContaining({ transaction: FAKE_TX }),
        }),
      );
    });

    it('is a no-op when the bounded context does not exist (findIdByName returns null)', async () => {
      findService.main.mockResolvedValue(null);

      await adapter.deleteByName('nonexistent', txOptions);

      expect(deleteByIdService.main).not.toHaveBeenCalled();
    });

    it('deletes using the resolved id — not the name', async () => {
      findService.main.mockResolvedValue({ id: BC_ID, name: BC_NAME });
      deleteByIdService.main.mockResolvedValue(undefined);

      await adapter.deleteByName(BC_NAME, txOptions);

      // First arg must be the resolved UUID, not the name string
      const firstArg = (deleteByIdService.main.mock.calls[0] as unknown[])[0];
      expect(firstArg).toBe(BC_ID);
      expect(firstArg).not.toBe(BC_NAME);
    });
  });
});
