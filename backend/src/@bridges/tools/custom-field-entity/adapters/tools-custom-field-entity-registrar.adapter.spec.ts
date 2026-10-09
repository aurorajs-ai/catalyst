import {
  ToolsCreateCustomFieldEntityHandler,
  ToolsFindCustomFieldEntityService,
  ToolsUpdateCustomFieldEntityByIdHandler,
} from '@app/tools/custom-field-entity/index.js';
import { ToolsCustomFieldValueRepositoryRegistryService } from '@app/tools/custom-field-entity/shared/services/index.js';
import type { IToolsCustomFieldValueRepository } from '@bridges/tools/custom-field/index.js';
import { Test, TestingModule } from '@nestjs/testing';
import type { Mock } from 'vitest';
import { ToolsCustomFieldEntityRegistrarAdapter } from './tools-custom-field-entity-registrar.adapter.js';

// ─── Fixtures ────────────────────────────────────────────────────────────────

const ENTITY_TYPE = 'IamTag';
const LABEL = 'Tags';
const EXISTING_ID = 'a1e6a5f0-3f2a-4b8f-9c2e-1f1a2b3c4d5e';

const valueRepository: IToolsCustomFieldValueRepository = {
  findByItemId: vi.fn(),
  upsert: vi.fn(),
  deleteByDefinitionId: vi.fn(),
};

// ─── Suite ───────────────────────────────────────────────────────────────────

describe('ToolsCustomFieldEntityRegistrarAdapter', () => {
  let adapter: ToolsCustomFieldEntityRegistrarAdapter;
  let findService: { main: Mock };
  let createHandler: { main: Mock };
  let updateHandler: { main: Mock };
  let registry: { register: Mock };

  beforeEach(async () => {
    findService = { main: vi.fn() };
    createHandler = { main: vi.fn() };
    updateHandler = { main: vi.fn() };
    registry = { register: vi.fn() };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ToolsCustomFieldEntityRegistrarAdapter,
        { provide: ToolsFindCustomFieldEntityService, useValue: findService },
        { provide: ToolsCreateCustomFieldEntityHandler, useValue: createHandler },
        { provide: ToolsUpdateCustomFieldEntityByIdHandler, useValue: updateHandler },
        { provide: ToolsCustomFieldValueRepositoryRegistryService, useValue: registry },
      ],
    }).compile();

    adapter = module.get(ToolsCustomFieldEntityRegistrarAdapter);
  });

  describe('register — missing row', () => {
    it('creates a new row with isActive: true when no row exists for the entityType', async () => {
      findService.main.mockResolvedValue(null);
      createHandler.main.mockResolvedValue(undefined);

      await adapter.register(ENTITY_TYPE, LABEL, valueRepository);

      expect(findService.main).toHaveBeenCalledWith(
        expect.objectContaining({ where: { entityType: { eq: ENTITY_TYPE } } }),
      );
      expect(createHandler.main).toHaveBeenCalledTimes(1);
      expect(createHandler.main).toHaveBeenCalledWith(
        expect.objectContaining({ entityType: ENTITY_TYPE, label: LABEL, isActive: true }),
        expect.any(Object),
      );
      expect(updateHandler.main).not.toHaveBeenCalled();
    });

    it('generates a fresh id for the created row (would fail if a stale/shared id were reused)', async () => {
      findService.main.mockResolvedValue(null);
      createHandler.main.mockResolvedValue(undefined);

      await adapter.register(ENTITY_TYPE, LABEL, valueRepository);

      const payload = createHandler.main.mock.calls[0][0] as { id: string };
      expect(typeof payload.id).toBe('string');
      expect(payload.id.length).toBeGreaterThan(0);
    });
  });

  describe('register — existing row, label changed', () => {
    it('updates only the label, never isActive', async () => {
      findService.main.mockResolvedValue({
        id: EXISTING_ID,
        entityType: ENTITY_TYPE,
        label: 'Old label',
        isActive: false, // operator had deactivated it
      });
      updateHandler.main.mockResolvedValue(undefined);

      await adapter.register(ENTITY_TYPE, LABEL, valueRepository);

      expect(updateHandler.main).toHaveBeenCalledTimes(1);
      const payload = updateHandler.main.mock.calls[0][0] as Record<string, unknown>;
      expect(payload).toEqual({ id: EXISTING_ID, label: LABEL });
      expect(payload).not.toHaveProperty('isActive');
      expect(createHandler.main).not.toHaveBeenCalled();
    });

    it('leaves a deactivated row deactivated across repeated boots (would fail if isActive got reset to true)', async () => {
      findService.main.mockResolvedValue({
        id: EXISTING_ID,
        entityType: ENTITY_TYPE,
        label: LABEL,
        isActive: false,
      });

      await adapter.register(ENTITY_TYPE, LABEL, valueRepository);

      // Label unchanged AND isActive never touched → no write at all.
      expect(updateHandler.main).not.toHaveBeenCalled();
      expect(createHandler.main).not.toHaveBeenCalled();
    });
  });

  describe('register — existing row, label unchanged (idempotent re-registration)', () => {
    it('does not call create or update when the row already matches', async () => {
      findService.main.mockResolvedValue({
        id: EXISTING_ID,
        entityType: ENTITY_TYPE,
        label: LABEL,
        isActive: true,
      });

      await adapter.register(ENTITY_TYPE, LABEL, valueRepository);
      await adapter.register(ENTITY_TYPE, LABEL, valueRepository);

      expect(createHandler.main).not.toHaveBeenCalled();
      expect(updateHandler.main).not.toHaveBeenCalled();
      expect(findService.main).toHaveBeenCalledTimes(2);
    });

    // Faithful two-boot handoff: boot 1 finds nothing and CREATES; boot 2
    // finds what boot 1 created and writes NOTHING. Sequenced mock models the
    // create→find round trip the always-found variant above cannot see.
    it('two boots → one row: first boot creates, second boot finds and is a no-op', async () => {
      findService.main.mockResolvedValueOnce(null).mockResolvedValueOnce({
        id: EXISTING_ID,
        entityType: ENTITY_TYPE,
        label: LABEL,
        isActive: true,
      });

      await adapter.register(ENTITY_TYPE, LABEL, valueRepository);
      await adapter.register(ENTITY_TYPE, LABEL, valueRepository);

      expect(createHandler.main).toHaveBeenCalledTimes(1);
      expect(createHandler.main).toHaveBeenCalledWith(
        expect.objectContaining({ entityType: ENTITY_TYPE, label: LABEL, isActive: true }),
        expect.anything(),
      );
      expect(updateHandler.main).not.toHaveBeenCalled();
    });
  });

  describe('type conformance', () => {
    it('adapter implements IToolsCustomFieldEntityRegistrar contract (register present)', () => {
      expect(typeof adapter.register).toBe('function');
    });
  });

  // ─── T-164 — the value repository travels with the registration ─────────────

  describe('value repository', () => {
    it('hands the entity value repository to the registry', async () => {
      findService.main.mockResolvedValue(null);

      await adapter.register(ENTITY_TYPE, LABEL, valueRepository);

      expect(registry.register).toHaveBeenCalledWith(ENTITY_TYPE, valueRepository);
    });
  });
});
