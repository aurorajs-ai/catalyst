import { ToolsCustomFieldDefinitionTypeEnum } from '@api/graphql.js';
import {
  ToolsCustomFieldDefinitionResolverService,
  ToolsCustomFieldValueValidatorService,
} from '@app/tools/custom-field-definition/shared/services/index.js';
import { ToolsCustomFieldValueRepositoryRegistryService } from '@app/tools/custom-field-entity/shared/services/index.js';
import { DRIZZLE_CONNECTION } from '@aurorajs.dev/core-back';
import type {
  IToolsCustomFieldValueRepository,
  ToolsCustomFieldDefinitionSnapshot,
  ToolsCustomFieldValueRow,
} from '@bridges/tools/custom-field/index.js';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import type { Mock } from 'vitest';
import { ToolsCustomFieldValueStoreAdapter } from './tools-custom-field-value-store.adapter.js';

const ENTITY_TYPE = 'FixtureCustomFieldChild';
const ITEM_ID = '0b0c5b1e-2f0a-4d6e-9a43-6f3c2a1b0c9d';

function definition(
  id: string,
  type: ToolsCustomFieldDefinitionTypeEnum,
  overrides: Partial<ToolsCustomFieldDefinitionSnapshot> = {},
): ToolsCustomFieldDefinitionSnapshot {
  return {
    id,
    key: `${id}_key`,
    type,
    scale: null,
    required: false,
    searchable: false,
    filterable: false,
    labelI18n: null,
    ...overrides,
  };
}

const LOCATOR = definition('locator', ToolsCustomFieldDefinitionTypeEnum.TEXT);
const AMOUNT = definition('amount', ToolsCustomFieldDefinitionTypeEnum.NUMBER, { scale: 2 });
const DEFINITIONS = [LOCATOR, AMOUNT];

function storedRow(definitionId: string, columns: Partial<ToolsCustomFieldValueRow>) {
  return {
    id: `row-${definitionId}`,
    definitionId,
    valueText: null,
    valueNumber: null,
    valueDate: null,
    valueBoolean: null,
    valueOptionId: null,
    valueOptionIds: null,
    valueEncrypted: null,
    createdAt: 1,
    updatedAt: 1,
    ...columns,
  };
}

describe('ToolsCustomFieldValueStoreAdapter', () => {
  let adapter: ToolsCustomFieldValueStoreAdapter;
  let validator: ToolsCustomFieldValueValidatorService;
  let valueRepository: {
    findByItemId: Mock;
    upsert: Mock;
    deleteByDefinitionId: Mock;
  };
  let registry: { valueRepositoryFor: Mock };
  let db: { transaction: Mock };
  const ownTx = { name: 'own-tx' };
  const callerTx = { name: 'caller-tx' };

  const reader = {
    resolveDefinition: vi.fn(),
    resolveDefinitionByKey: vi.fn(),
    listRequiredDefinitions: vi.fn(),
    listActiveOptionIds: vi.fn(),
    listActiveDefinitions: vi.fn(),
  };

  beforeEach(async () => {
    valueRepository = {
      findByItemId: vi.fn().mockResolvedValue([]),
      upsert: vi.fn().mockResolvedValue(undefined),
      deleteByDefinitionId: vi.fn().mockResolvedValue(undefined),
    };
    registry = {
      valueRepositoryFor: vi.fn((entityType: string) => {
        if (entityType !== ENTITY_TYPE) throw new Error(`unregistered ${entityType}`);
        return valueRepository satisfies IToolsCustomFieldValueRepository;
      }),
    };
    db = { transaction: vi.fn(async (work: (tx: unknown) => Promise<unknown>) => work(ownTx)) };

    reader.resolveDefinition.mockImplementation(async (id: string) => {
      const found = DEFINITIONS.find((candidate) => candidate.id === id);
      if (!found) throw new NotFoundException({ statusCode: 404, message: id });
      return found;
    });
    reader.resolveDefinitionByKey.mockImplementation(async (key: string) => {
      const found = DEFINITIONS.find((candidate) => candidate.key === key);
      if (!found) throw new NotFoundException({ statusCode: 404, message: key });
      return found;
    });
    reader.listRequiredDefinitions.mockResolvedValue([]);
    reader.listActiveOptionIds.mockResolvedValue([]);
    reader.listActiveDefinitions.mockResolvedValue(DEFINITIONS);

    const module = await Test.createTestingModule({
      providers: [
        ToolsCustomFieldValueStoreAdapter,
        ToolsCustomFieldValueValidatorService,
        { provide: ToolsCustomFieldDefinitionResolverService, useValue: reader },
        { provide: ToolsCustomFieldValueRepositoryRegistryService, useValue: registry },
        { provide: DRIZZLE_CONNECTION, useValue: db },
      ],
    }).compile();

    adapter = module.get(ToolsCustomFieldValueStoreAdapter);
    validator = module.get(ToolsCustomFieldValueValidatorService);
  });

  describe('one validator for both entry points (AC3)', () => {
    it('the key path and the definitionId path both build their plan through the validator', async () => {
      const buildWritePlan = vi.spyOn(validator, 'buildWritePlan');

      await adapter.saveByKey(ENTITY_TYPE, ITEM_ID, { locator_key: 'L-1' });
      await adapter.saveByDefinitionId(
        ENTITY_TYPE,
        ITEM_ID,
        [{ definitionId: 'locator', value: 'L-1' }],
        'update',
      );

      expect(buildWritePlan).toHaveBeenCalledTimes(2);
      expect(buildWritePlan.mock.calls[0][0]).toMatchObject({ identifiedBy: 'key' });
      expect(buildWritePlan.mock.calls[1][0]).toMatchObject({ identifiedBy: 'definitionId' });
      // both entries persist the very same row
      expect(valueRepository.upsert.mock.calls[0][1]).toMatchObject({
        definitionId: 'locator',
        valueText: 'L-1',
      });
      expect(valueRepository.upsert.mock.calls[1][1]).toMatchObject({
        definitionId: 'locator',
        valueText: 'L-1',
      });
    });

    it('the same wrong-typed value is rejected with the same error by both entry points, and nothing is written', async () => {
      const byKey = adapter
        .saveByKey(ENTITY_TYPE, ITEM_ID, { amount_key: 'not a number' })
        .catch((error: unknown) => error);
      const byDefinitionId = adapter
        .saveByDefinitionId(
          ENTITY_TYPE,
          ITEM_ID,
          [{ definitionId: 'amount', value: 'not a number' }],
          'update',
        )
        .catch((error: unknown) => error);

      const [keyError, idError] = await Promise.all([byKey, byDefinitionId]);

      expect(keyError).toBeInstanceOf(BadRequestException);
      expect((keyError as BadRequestException).getResponse()).toEqual(
        (idError as BadRequestException).getResponse(),
      );
      expect((keyError as BadRequestException).getResponse()).toMatchObject({
        translation: 'tools.error.customFieldValueInvalidType',
        placeholders: { key: 'amount_key' },
      });
      expect(valueRepository.upsert).not.toHaveBeenCalled();
      expect(valueRepository.deleteByDefinitionId).not.toHaveBeenCalled();
    });

    it('an unknown key is rejected (fail closed) and nothing is written', async () => {
      await expect(
        adapter.saveByKey(ENTITY_TYPE, ITEM_ID, { distribution_code: 'D-1' }),
      ).rejects.toThrow(NotFoundException);
      expect(valueRepository.upsert).not.toHaveBeenCalled();
    });
  });

  describe('writes', () => {
    it('upserts each planned value as a full row of the item and deletes emptied ones', async () => {
      await adapter.saveByKey(ENTITY_TYPE, ITEM_ID, { locator_key: 'L-1', amount_key: null });

      expect(valueRepository.upsert).toHaveBeenCalledTimes(1);
      const [itemId, row] = valueRepository.upsert.mock.calls[0];
      expect(itemId).toBe(ITEM_ID);
      expect(row).toMatchObject({ definitionId: 'locator', valueText: 'L-1', valueNumber: null });
      expect(typeof row.id).toBe('string');
      expect(typeof row.createdAt).toBe('number');
      expect(row.updatedAt).toBe(row.createdAt);
      expect(valueRepository.deleteByDefinitionId).toHaveBeenCalledWith(
        ITEM_ID,
        'amount',
        expect.anything(),
      );
    });

    it('saveByKey treats an undefined value as a key left out — the stored value is kept', async () => {
      await adapter.saveByKey(ENTITY_TYPE, ITEM_ID, { locator_key: undefined, amount_key: 3 });

      expect(reader.resolveDefinitionByKey).not.toHaveBeenCalledWith(
        'locator_key',
        expect.anything(),
        expect.anything(),
      );
      expect(valueRepository.deleteByDefinitionId).not.toHaveBeenCalled();
      expect(valueRepository.upsert).toHaveBeenCalledTimes(1);
      expect(valueRepository.upsert.mock.calls[0][1]).toMatchObject({ definitionId: 'amount' });
    });

    it('saveByKey merges over the persisted values (update mode) — a persisted required value satisfies the check', async () => {
      const required = definition('required', ToolsCustomFieldDefinitionTypeEnum.TEXT, {
        required: true,
      });
      reader.listRequiredDefinitions.mockResolvedValue([required]);
      valueRepository.findByItemId.mockResolvedValue([storedRow('required', { valueText: 'x' })]);

      await expect(
        adapter.saveByKey(ENTITY_TYPE, ITEM_ID, { locator_key: 'L-1' }),
      ).resolves.toBeUndefined();
    });

    it("saveByDefinitionId in 'create' mode never reads persisted rows", async () => {
      await adapter.saveByDefinitionId(ENTITY_TYPE, ITEM_ID, [], 'create');

      expect(valueRepository.findByItemId).not.toHaveBeenCalled();
    });
  });

  describe('transaction (AC4)', () => {
    it("runs every store call on the caller's transaction and opens none of its own", async () => {
      await adapter.saveByKey(
        ENTITY_TYPE,
        ITEM_ID,
        { locator_key: 'L-1', amount_key: null },
        { transaction: callerTx },
      );

      expect(db.transaction).not.toHaveBeenCalled();
      expect(valueRepository.findByItemId).toHaveBeenCalledWith(ITEM_ID, {
        transaction: callerTx,
      });
      expect(valueRepository.upsert.mock.calls[0][2]).toEqual({ transaction: callerTx });
      expect(valueRepository.deleteByDefinitionId.mock.calls[0][2]).toEqual({
        transaction: callerTx,
      });
    });

    it('opens its own transaction when the caller passes none, and runs every store call on it', async () => {
      await adapter.saveByDefinitionId(
        ENTITY_TYPE,
        ITEM_ID,
        [
          { definitionId: 'locator', value: 'L-1' },
          { definitionId: 'amount', value: null },
        ],
        'update',
      );

      expect(db.transaction).toHaveBeenCalledTimes(1);
      expect(valueRepository.findByItemId).toHaveBeenCalledWith(ITEM_ID, { transaction: ownTx });
      expect(valueRepository.upsert.mock.calls[0][2]).toEqual({ transaction: ownTx });
      expect(valueRepository.deleteByDefinitionId.mock.calls[0][2]).toEqual({
        transaction: ownTx,
      });
    });

    it('runs every definition lookup of a save on the same transaction — none borrows a second pooled connection', async () => {
      reader.listActiveOptionIds.mockResolvedValue([]);
      const assertEveryLookupOn = (tx: unknown) => {
        for (const lookup of [
          reader.resolveDefinition,
          reader.resolveDefinitionByKey,
          reader.listRequiredDefinitions,
        ]) {
          for (const call of lookup.mock.calls) {
            expect(call.at(-1)).toMatchObject({ transaction: tx });
          }
        }
      };

      await adapter.saveByKey(
        ENTITY_TYPE,
        ITEM_ID,
        { locator_key: 'L-1' },
        { transaction: callerTx },
      );
      expect(reader.resolveDefinitionByKey).toHaveBeenCalled();
      expect(reader.listRequiredDefinitions).toHaveBeenCalled();
      assertEveryLookupOn(callerTx);

      vi.clearAllMocks();
      await adapter.saveByDefinitionId(
        ENTITY_TYPE,
        ITEM_ID,
        [{ definitionId: 'locator', value: 'L-1' }],
        'update',
      );
      expect(reader.resolveDefinition).toHaveBeenCalled();
      expect(reader.listRequiredDefinitions).toHaveBeenCalled();
      assertEveryLookupOn(ownTx);
    });

    it('keeps the other caller options alongside the transaction', async () => {
      await adapter.saveByKey(
        ENTITY_TYPE,
        ITEM_ID,
        { locator_key: 'L-1' },
        { transaction: callerTx, auditing: null },
      );

      expect(valueRepository.upsert.mock.calls[0][2]).toEqual({
        transaction: callerTx,
        auditing: null,
      });
    });
  });

  describe('readByKey', () => {
    it('returns key → typed value, read on the caller transaction', async () => {
      valueRepository.findByItemId.mockResolvedValue([
        storedRow('locator', { valueText: 'L-1' }),
        storedRow('amount', { valueNumber: '12.50' }),
      ]);

      const values = await adapter.readByKey(ENTITY_TYPE, ITEM_ID, { transaction: callerTx });

      expect(values).toEqual({ locator_key: 'L-1', amount_key: 12.5 });
      expect(reader.listActiveDefinitions).toHaveBeenCalledWith(ENTITY_TYPE, {
        transaction: callerTx,
      });
      expect(valueRepository.findByItemId).toHaveBeenCalledWith(ITEM_ID, {
        transaction: callerTx,
      });
    });

    it('leaves out a stored value whose definition no longer resolves for the entity (fail closed)', async () => {
      valueRepository.findByItemId.mockResolvedValue([
        storedRow('locator', { valueText: 'L-1' }),
        storedRow('soft-deleted-definition', { valueText: 'orphan' }),
      ]);

      expect(await adapter.readByKey(ENTITY_TYPE, ITEM_ID)).toEqual({ locator_key: 'L-1' });
    });
  });

  describe('unregistered entityType', () => {
    it('rejects a save and a read for an entityType that registered no value repository', async () => {
      await expect(
        adapter.saveByKey('Unregistered', ITEM_ID, { locator_key: 'x' }),
      ).rejects.toThrow(/Unregistered/);
      await expect(adapter.readByKey('Unregistered', ITEM_ID)).rejects.toThrow(/Unregistered/);
      expect(db.transaction).not.toHaveBeenCalled();
      expect(reader.resolveDefinitionByKey).not.toHaveBeenCalled();
    });
  });
});
