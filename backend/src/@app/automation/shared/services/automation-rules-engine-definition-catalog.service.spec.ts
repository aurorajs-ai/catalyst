import { AutomationRulesEngineDefinitionColumnKindEnum } from '@api/graphql.js';
import { AutomationGetRulesEngineActionTypesService } from '@app/automation/rules-engine-action-type/application/get/automation-get-rules-engine-action-types.service.js';
import { AutomationFindRulesEngineEntityByIdService } from '@app/automation/rules-engine-entity/application/find/automation-find-rules-engine-entity-by-id.service.js';
import { AutomationGetRulesEngineFieldsService } from '@app/automation/rules-engine-field/application/get/automation-get-rules-engine-fields.service.js';
import { AutomationGetRulesEngineOperatorsService } from '@app/automation/rules-engine-operator/application/get/automation-get-rules-engine-operators.service.js';
import { BadRequestException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { AutomationRulesEngineDefinitionCatalogService } from './automation-rules-engine-definition-catalog.service.js';
import { AutomationRulesEngineRegistryService } from './automation-rules-engine-registry.service.js';
import { AutomationRulesEngineStateCodeOptionsService } from './automation-rules-engine-state-code-options.service.js';

const CONDITION = AutomationRulesEngineDefinitionColumnKindEnum.CONDITION;
const ACTION = AutomationRulesEngineDefinitionColumnKindEnum.ACTION;

/**
 * Builds what the save validation reads: the catalog rows of the columns it names and the lookup
 * of option codes through the in-memory registry (design D5/D7).
 */
describe('AutomationRulesEngineDefinitionCatalogService', () => {
  const txMeta = { timezone: 'UTC', repositoryOptions: { auditing: null, transaction: { tx: 1 } } };

  const findEntityByIdService = { main: vi.fn() };
  const getFieldsService = { main: vi.fn() };
  const getOperatorsService = { main: vi.fn() };
  const getActionTypesService = { main: vi.fn() };
  const registry = { findEntity: vi.fn() };
  const stateCodeOptionsService = { main: vi.fn() };

  const stateOptions = vi.fn();
  const partnerOptions = vi.fn();

  const desired = {
    id: 'def-1',
    entityId: 'entity-1',
    name: 'Routing',
    columns: [
      { id: 'c-1', kind: CONDITION, fieldId: 'f-state', operatorId: 'op-equals' },
      { id: 'c-2', kind: CONDITION, fieldId: 'f-state', operatorId: 'op-exists' },
      { id: 'c-3', kind: ACTION, actionTypeId: 't-associate' },
    ],
    rows: [],
  };

  let service: AutomationRulesEngineDefinitionCatalogService;

  beforeEach(async () => {
    vi.clearAllMocks();
    findEntityByIdService.main.mockResolvedValue({ id: 'entity-1', entityType: 'Fixture' });
    getFieldsService.main.mockResolvedValue([
      { id: 'f-state', entityId: 'entity-1', code: 'STATE', valueType: 'OPTIONS' },
    ]);
    getOperatorsService.main.mockResolvedValue([
      {
        id: 'op-equals',
        code: 'EQUALS',
        valueKind: 'SINGLE',
        valueTypes: ['TEXT', 'BOOLEAN'],
      },
      { id: 'op-exists', code: 'EXISTS', valueKind: 'NONE', valueTypes: ['TEXT', 'NUMBER'] },
      { id: 'op-in', code: 'IN', valueKind: 'LIST', valueTypes: ['OPTIONS'] },
    ]);
    getActionTypesService.main.mockResolvedValue([
      { id: 't-associate', entityId: 'entity-1', code: 'ASSOCIATE_PARTNER', parameters: null },
    ]);
    stateOptions.mockResolvedValue([{ code: 'NEW', label: 'New', secret: 'must not leave' }]);
    partnerOptions.mockResolvedValue([{ code: 'P1', label: 'Partner 1' }]);
    registry.findEntity.mockReturnValue({
      entityType: 'Fixture',
      fields: [{ code: 'STATE', valueType: 'OPTIONS', options: stateOptions }],
      actions: [
        {
          code: 'ASSOCIATE_PARTNER',
          parameters: [
            {
              code: 'partnerCode',
              label: 'Partner',
              type: 'REFERENCE',
              required: true,
              options: partnerOptions,
            },
            { code: 'note', label: 'Note', type: 'TEXT', required: false },
          ],
        },
      ],
    });

    const moduleRef = await Test.createTestingModule({
      providers: [
        AutomationRulesEngineDefinitionCatalogService,
        { provide: AutomationFindRulesEngineEntityByIdService, useValue: findEntityByIdService },
        { provide: AutomationGetRulesEngineFieldsService, useValue: getFieldsService },
        { provide: AutomationGetRulesEngineOperatorsService, useValue: getOperatorsService },
        { provide: AutomationGetRulesEngineActionTypesService, useValue: getActionTypesService },
        { provide: AutomationRulesEngineRegistryService, useValue: registry },
        {
          provide: AutomationRulesEngineStateCodeOptionsService,
          useValue: stateCodeOptionsService,
        },
      ],
    }).compile();

    service = moduleRef.get(AutomationRulesEngineDefinitionCatalogService);
  });

  it('rejects an entity that does not exist with a translated 400', async () => {
    findEntityByIdService.main.mockResolvedValue(null);

    const rejection = service.main(desired, null, txMeta);

    await expect(rejection).rejects.toBeInstanceOf(BadRequestException);
    await expect(rejection).rejects.toMatchObject({
      response: { translation: 'automation.error.rulesEngineOptionsEntityUnknown' },
    });
  });

  it('reads only the referenced catalog rows, once each, through the transaction handle', async () => {
    await service.main(desired, null, txMeta);

    expect(getFieldsService.main).toHaveBeenCalledWith(
      { where: { id: { in: ['f-state'] } } },
      {},
      txMeta,
    );
    expect(getOperatorsService.main).toHaveBeenCalledWith(
      { where: { id: { in: ['op-equals', 'op-exists'] } } },
      {},
      txMeta,
    );
    expect(getActionTypesService.main).toHaveBeenCalledWith(
      { where: { id: { in: ['t-associate'] } } },
      {},
      txMeta,
    );
  });

  it('does not query a catalog table the columns never reference', async () => {
    await service.main({ ...desired, columns: [], rows: [] }, null, txMeta);

    expect(getFieldsService.main).not.toHaveBeenCalled();
    expect(getOperatorsService.main).not.toHaveBeenCalled();
    expect(getActionTypesService.main).not.toHaveBeenCalled();
  });

  it('indexes the rows by id and carries the entity and the stored column kinds', async () => {
    const catalog = await service.main(
      desired,
      {
        id: 'def-1',
        entityId: 'entity-1',
        name: 'Routing',
        description: null,
        sort: 0,
        columns: [
          {
            id: 'c-1',
            kind: CONDITION,
            sort: 0,
            fieldId: 'f-state',
            operatorId: 'op-equals',
            actionTypeId: null,
            allowedValues: null,
          },
        ],
        rows: [],
      },
      txMeta,
    );

    expect(catalog.entityId).toBe('entity-1');
    expect(catalog.fields.get('f-state')).toMatchObject({ code: 'STATE', valueType: 'OPTIONS' });
    expect(catalog.operators.get('op-exists')).toMatchObject({ valueKind: 'NONE' });
    expect(catalog.operators.get('op-in')).toMatchObject({ valueKind: 'LIST' });
    expect(catalog.operators.get('op-equals')?.valueTypes).toEqual(['TEXT', 'BOOLEAN']);
    expect(catalog.operators.get('op-exists')?.valueTypes).toEqual(['TEXT', 'NUMBER']);
    expect(catalog.actionTypes.get('t-associate')).toMatchObject({ code: 'ASSOCIATE_PARTNER' });
    expect([...catalog.persistedColumnKinds]).toEqual([['c-1', CONDITION]]);
  });

  describe('findOptionCodes', () => {
    it('asks the field resolver for the codes with the engine limit and returns the codes only', async () => {
      const catalog = await service.main(desired, null, txMeta);

      const found = await catalog.findOptionCodes({ type: 'field', fieldCode: 'STATE' }, ['NEW']);

      expect(stateOptions).toHaveBeenCalledWith({ codes: ['NEW'], limit: 50 });
      expect(found).toEqual(['NEW']);
    });

    it('asks the declared resolver of an action parameter', async () => {
      const catalog = await service.main(desired, null, txMeta);

      const found = await catalog.findOptionCodes(
        { type: 'parameter', actionTypeCode: 'ASSOCIATE_PARTNER', parameterCode: 'partnerCode' },
        ['P1'],
      );

      expect(partnerOptions).toHaveBeenCalledWith({ codes: ['P1'], limit: 50 });
      expect(found).toEqual(['P1']);
    });

    it('resolves the built-in MOVE_TO_STATE through the state options of the entity machine', async () => {
      stateCodeOptionsService.main.mockResolvedValue([
        { code: 'stateId:DONE', label: 'Estado: Done' },
      ]);
      registry.findEntity.mockReturnValue({
        entityType: 'Fixture',
        fields: [],
        actions: [],
        stateMachines: [{ field: 'stateId' }],
      });
      const catalog = await service.main(desired, null, txMeta);

      const found = await catalog.findOptionCodes(
        { type: 'parameter', actionTypeCode: 'MOVE_TO_STATE', parameterCode: 'stateCode' },
        ['stateId:DONE'],
      );

      expect(stateCodeOptionsService.main).toHaveBeenCalledWith('Fixture', ['stateId'], {
        codes: ['stateId:DONE'],
        limit: 50,
      });
      expect(found).toEqual(['stateId:DONE']);
    });

    it('rejects MOVE_TO_STATE for an entity that did not opt in to the state machine', async () => {
      const catalog = await service.main(desired, null, txMeta);

      await expect(
        catalog.findOptionCodes(
          { type: 'parameter', actionTypeCode: 'MOVE_TO_STATE', parameterCode: 'stateCode' },
          ['DONE'],
        ),
      ).rejects.toMatchObject({
        response: { translation: 'automation.error.rulesEngineOptionsNotRegistered' },
      });
      expect(stateCodeOptionsService.main).not.toHaveBeenCalled();
    });

    it('rejects, translated, a code the running application no longer registers', async () => {
      registry.findEntity.mockReturnValue({ entityType: 'Fixture', fields: [], actions: [] });
      const catalog = await service.main(desired, null, txMeta);

      for (const target of [
        { type: 'field', fieldCode: 'STATE' } as const,
        {
          type: 'parameter',
          actionTypeCode: 'ASSOCIATE_PARTNER',
          parameterCode: 'partnerCode',
        } as const,
      ]) {
        const rejection = catalog.findOptionCodes(target, ['x']);

        await expect(rejection).rejects.toBeInstanceOf(BadRequestException);
        await expect(rejection).rejects.toMatchObject({
          response: { translation: 'automation.error.rulesEngineOptionsNotRegistered' },
        });
      }
    });

    it('rejects, translated, when the entity itself is not registered in this process', async () => {
      registry.findEntity.mockReturnValue(undefined);
      const catalog = await service.main(desired, null, txMeta);

      await expect(
        catalog.findOptionCodes({ type: 'field', fieldCode: 'STATE' }, ['x']),
      ).rejects.toMatchObject({
        response: { translation: 'automation.error.rulesEngineOptionsNotRegistered' },
      });
    });
  });
});
