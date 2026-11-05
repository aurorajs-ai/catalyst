import {
  AutomationRulesEngineDefinitionColumnKindEnum,
  type AutomationSaveRulesEngineDefinitionInput,
} from '@api/graphql.js';
import { AutomationFindRulesEngineDefinitionService } from '@app/automation/rules-engine-definition/application/find/automation-find-rules-engine-definition.service.js';
import { AutomationGetRulesEngineDefinitionsService } from '@app/automation/rules-engine-definition/application/get/automation-get-rules-engine-definitions.service.js';
import { AutomationGetRulesEngineRulesService } from '@app/automation/rules-engine-rule/application/get/automation-get-rules-engine-rules.service.js';
import {
  AUTOMATION_RULES_ENGINE_ROWS_PERMISSION,
  AUTOMATION_RULES_ENGINE_STRUCTURE_PERMISSION,
  AutomationRulesEngineDefinitionCatalogService,
  AutomationRulesEngineRenumberService,
  AutomationRulesEngineWritePlanExecutorService,
  type AutomationRulesEngineValidationCatalog,
} from '@app/automation/shared/index.js';
import { DRIZZLE_CONNECTION } from '@aurorajs.dev/core-back';
import { BadRequestException, ForbiddenException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { AutomationSaveRulesEngineDefinitionHandler } from './automation-save-rules-engine-definition.handler.js';

const CONDITION = AutomationRulesEngineDefinitionColumnKindEnum.CONDITION;
const ACTION = AutomationRulesEngineDefinitionColumnKindEnum.ACTION;

/**
 * The save handler is the single write door of rules, conditions and actions (design D3/D9): one
 * transaction, permission check and validation before the first write, plan applied in that
 * transaction, entity renumbered at the end. The pure pieces have their own specs; these cases pin
 * the orchestration, so the collaborators are mocked and each assertion names an observable
 * consequence (what was written, with which handle, in which order).
 */
describe('AutomationSaveRulesEngineDefinitionHandler', () => {
  const ENTITY_ID = 'entity-1';
  const tx = { marker: 'FAKE_TX_HANDLE' };
  const grantedBoth = [
    AUTOMATION_RULES_ENGINE_STRUCTURE_PERMISSION,
    AUTOMATION_RULES_ENGINE_ROWS_PERMISSION,
  ];

  const handlerMeta = (permissions: string[] = grantedBoth) => ({
    timezone: 'UTC',
    repositoryOptions: { auditing: null },
    currentAccount: { dPermissions: { all: permissions } } as never,
  });
  const txMeta = (meta: ReturnType<typeof handlerMeta>) => ({
    ...meta,
    repositoryOptions: { ...meta.repositoryOptions, transaction: tx },
  });

  const db = {
    transaction: vi.fn(),
  };
  const findDefinitionService = { main: vi.fn() };
  const getDefinitionsService = { main: vi.fn() };
  const getRulesService = { main: vi.fn() };
  const catalogService = { main: vi.fn() };
  const executor = { main: vi.fn() };
  const renumberService = { main: vi.fn() };

  /** The catalog the payload below validates against. */
  const catalog = (): AutomationRulesEngineValidationCatalog => ({
    entityId: ENTITY_ID,
    fields: new Map([
      ['f-code', { id: 'f-code', entityId: ENTITY_ID, code: 'CODE', valueType: 'TEXT' }],
    ]),
    operators: new Map([
      ['op-equals', { id: 'op-equals', code: 'EQUALS', valueKind: 'SINGLE', valueTypes: ['TEXT'] }],
    ]),
    actionTypes: new Map([
      [
        't-hold',
        {
          id: 't-hold',
          entityId: ENTITY_ID,
          code: 'HOLD',
          parameters: [{ code: 'days', label: 'Days', type: 'NUMBER', required: true }],
        },
      ],
    ]),
    persistedColumnKinds: new Map(),
    findOptionCodes: vi.fn(),
  });

  const payload = (): AutomationSaveRulesEngineDefinitionInput => ({
    id: 'def-1',
    entityId: ENTITY_ID,
    name: 'Routing',
    columns: [
      { id: 'c-code', kind: CONDITION, fieldId: 'f-code', operatorId: 'op-equals' },
      { id: 'c-hold', kind: ACTION, actionTypeId: 't-hold' },
    ],
    rows: [
      {
        id: 'r-1',
        isActive: true,
        isStopsEvaluation: false,
        cells: [
          { columnId: 'c-code', value: 'A-1' },
          { columnId: 'c-hold', parameters: { days: 7 } },
        ],
      },
    ],
  });

  /** What the repository returns for the stored definition: relations loaded, extra columns kept. */
  const stored = () => ({
    id: 'def-1',
    rowId: 1,
    entityId: ENTITY_ID,
    name: 'Routing',
    sort: 0,
    columns: [
      {
        id: 'c-code',
        kind: CONDITION,
        sort: 0,
        fieldId: 'f-code',
        operatorId: 'op-equals',
        actionTypeId: null,
        allowedValues: null,
      },
      {
        id: 'c-hold',
        kind: ACTION,
        sort: 1,
        fieldId: null,
        operatorId: null,
        actionTypeId: 't-hold',
        allowedValues: null,
      },
    ],
    rows: [
      {
        id: 'r-1',
        sort: 0,
        isActive: true,
        isStopsEvaluation: false,
        cells: [
          { id: 'cell-1', columnId: 'c-code', value: 'A-1', parameters: null },
          { id: 'cell-2', columnId: 'c-hold', value: null, parameters: { days: 7 } },
        ],
      },
    ],
  });

  const storedRule = {
    id: 'rule-1',
    definitionRowId: 'r-1',
    name: 'Routing',
    priority: 10,
    isActive: true,
    isStopsEvaluation: false,
    conditions: [{ id: 'cond-1' }],
    actions: [{ id: 'act-1' }],
  };

  let handler: AutomationSaveRulesEngineDefinitionHandler;

  beforeEach(async () => {
    vi.clearAllMocks();
    db.transaction.mockImplementation(async (callback: (t: unknown) => Promise<unknown>) =>
      callback(tx),
    );
    findDefinitionService.main.mockResolvedValue(null);
    getDefinitionsService.main.mockResolvedValue([]);
    getRulesService.main.mockResolvedValue([]);
    catalogService.main.mockResolvedValue(catalog());
    executor.main.mockResolvedValue(undefined);
    renumberService.main.mockResolvedValue(undefined);

    const moduleRef = await Test.createTestingModule({
      providers: [
        AutomationSaveRulesEngineDefinitionHandler,
        { provide: DRIZZLE_CONNECTION, useValue: db },
        { provide: AutomationFindRulesEngineDefinitionService, useValue: findDefinitionService },
        { provide: AutomationGetRulesEngineDefinitionsService, useValue: getDefinitionsService },
        { provide: AutomationGetRulesEngineRulesService, useValue: getRulesService },
        { provide: AutomationRulesEngineDefinitionCatalogService, useValue: catalogService },
        { provide: AutomationRulesEngineWritePlanExecutorService, useValue: executor },
        { provide: AutomationRulesEngineRenumberService, useValue: renumberService },
      ],
    }).compile();

    handler = moduleRef.get(AutomationSaveRulesEngineDefinitionHandler);
  });

  /** Everything that writes or reads inside the transaction must have been handed this handle. */
  const expectNoWrite = () => {
    expect(executor.main).not.toHaveBeenCalled();
    expect(renumberService.main).not.toHaveBeenCalled();
  };

  describe('a new definition', () => {
    it('applies the plan and renumbers the entity, both on the transaction handle', async () => {
      const meta = handlerMeta();

      await handler.main(payload(), meta);

      expect(db.transaction).toHaveBeenCalledTimes(1);
      expect(executor.main).toHaveBeenCalledTimes(1);
      expect(executor.main.mock.calls[0]![1]).toEqual(txMeta(meta));
      expect(renumberService.main).toHaveBeenCalledWith(ENTITY_ID, txMeta(meta));
    });

    it('reads the stored state, the other definitions and the rules through the same handle', async () => {
      const meta = handlerMeta();

      await handler.main(payload(), meta);

      const handles = [
        findDefinitionService.main.mock.calls[0]![2],
        getDefinitionsService.main.mock.calls[0]![2],
        catalogService.main.mock.calls[0]![2],
      ];

      for (const handle of handles) {
        expect(handle.repositoryOptions.transaction).toBe(tx);
      }
    });

    it('appends the definition after the existing ones and derives the priorities from the two levels', async () => {
      getDefinitionsService.main.mockResolvedValue([
        {
          id: 'other',
          entityId: ENTITY_ID,
          sort: 4,
          rows: [
            { id: 'o-1', sort: 0, isActive: true },
            { id: 'o-2', sort: 1, isActive: false },
          ],
        },
      ]);

      await handler.main(payload(), handlerMeta());

      const plan = executor.main.mock.calls[0]![0];

      expect(plan.createDefinition).toEqual(
        expect.objectContaining({ id: 'def-1', entityId: ENTITY_ID, name: 'Routing', sort: 5 }),
      );
      // two rows of the earlier definition (10, 20, the inactive one included), then this one
      expect(plan.createRules).toEqual([expect.objectContaining({ priority: 30 })]);
    });

    it('writes the description in the plan of the transaction', async () => {
      const desired = { ...payload(), description: 'Routes by code\nand region' };

      await handler.main(desired, handlerMeta());

      expect(executor.main.mock.calls[0]![0].createDefinition).toEqual(
        expect.objectContaining({ id: 'def-1', description: 'Routes by code\nand region' }),
      );
    });

    it('returns the saved definition with its relations, read after the transaction', async () => {
      const saved = { id: 'def-1', entityId: ENTITY_ID, name: 'Routing', sort: 0 };
      findDefinitionService.main.mockResolvedValueOnce(null).mockResolvedValueOnce(saved);

      const result = await handler.main(payload(), handlerMeta());

      expect(result).toEqual(expect.objectContaining({ id: 'def-1', name: 'Routing' }));
      const finalRead = findDefinitionService.main.mock.calls[1]!;

      expect(finalRead[0]).toEqual({
        where: { id: { eq: 'def-1' } },
        relations: { columns: true, rows: { relations: { cells: true } } },
      });
      expect(finalRead[2].repositoryOptions.transaction).toBeUndefined();
    });
  });

  describe('a stored definition', () => {
    beforeEach(() => {
      findDefinitionService.main.mockResolvedValueOnce(stored());
      getRulesService.main.mockResolvedValue([storedRule]);
    });

    it('plans the delta against the stored state and recreates the children of the kept rule', async () => {
      const desired = payload();
      desired.rows[0]!.cells[0]!.value = 'B-2';

      await handler.main(desired, handlerMeta());

      const plan = executor.main.mock.calls[0]![0];

      expect(plan.createDefinition).toBeNull();
      expect(plan.updateCells).toEqual([{ id: 'cell-1', value: 'B-2' }]);
      expect(plan.createRules).toEqual([]);
      expect(plan.deleteConditionIds).toEqual(['cond-1']);
      expect(plan.deleteActionIds).toEqual(['act-1']);
      expect(plan.createConditions).toEqual([
        expect.objectContaining({ ruleId: 'rule-1', value: 'B-2' }),
      ]);
    });

    it('carries a toggled stop flag to the row and to its rule in the executor plan', async () => {
      const desired = payload();
      desired.rows[0]!.isStopsEvaluation = true;

      await handler.main(desired, handlerMeta());

      const plan = executor.main.mock.calls[0]![0];

      expect(plan.updateRows).toEqual([{ id: 'r-1', isStopsEvaluation: true }]);
      expect(plan.updateRules).toEqual([{ id: 'rule-1', isStopsEvaluation: true }]);
    });

    it('rejects a stop flag toggle from an account that holds only the structure permission (403)', async () => {
      const desired = payload();
      desired.rows[0]!.isStopsEvaluation = true;

      const rejection = handler.main(
        desired,
        handlerMeta([AUTOMATION_RULES_ENGINE_STRUCTURE_PERMISSION]),
      );

      await expect(rejection).rejects.toBeInstanceOf(ForbiddenException);
      await expect(rejection).rejects.toThrow(AUTOMATION_RULES_ENGINE_ROWS_PERMISSION);
      expectNoWrite();
    });

    it('excludes the definition itself from the "other definitions" it numbers around', async () => {
      await handler.main(payload(), handlerMeta());

      expect(getDefinitionsService.main.mock.calls[0]![0]).toEqual({
        where: { and: [{ entityId: { eq: ENTITY_ID } }, { id: { ne: 'def-1' } }] },
        relations: { rows: true },
      });
      expect(getRulesService.main.mock.calls[0]![0]).toEqual({
        where: { definitionId: { eq: 'def-1' } },
        relations: { conditions: true, actions: true },
      });
    });

    it('rejects a payload that moves the definition to another entity, writing nothing', async () => {
      const rejection = handler.main({ ...payload(), entityId: 'entity-2' }, handlerMeta());

      await expect(rejection).rejects.toBeInstanceOf(BadRequestException);
      await expect(rejection).rejects.toMatchObject({
        response: { translation: 'automation.error.rulesEngineDefinitionEntityChanged' },
      });
      expect(catalogService.main).not.toHaveBeenCalled();
      expectNoWrite();
    });

    it('rejects a structure change from an account that holds only the rows permission (403)', async () => {
      const desired = payload();
      desired.name = 'Routing v2';

      const rejection = handler.main(
        desired,
        handlerMeta([AUTOMATION_RULES_ENGINE_ROWS_PERMISSION]),
      );

      await expect(rejection).rejects.toBeInstanceOf(ForbiddenException);
      await expect(rejection).rejects.toThrow(AUTOMATION_RULES_ENGINE_STRUCTURE_PERMISSION);
      expectNoWrite();
    });

    it('plans a changed description as a definition delta', async () => {
      const desired = { ...payload(), description: 'Routes by code' };

      await handler.main(desired, handlerMeta());

      expect(executor.main.mock.calls[0]![0].updateDefinition).toEqual({
        id: 'def-1',
        description: 'Routes by code',
      });
    });

    it('rejects a description change from an account that holds only the rows permission (403)', async () => {
      const desired = { ...payload(), description: 'Routes by code' };

      const rejection = handler.main(
        desired,
        handlerMeta([AUTOMATION_RULES_ENGINE_ROWS_PERMISSION]),
      );

      await expect(rejection).rejects.toBeInstanceOf(ForbiddenException);
      await expect(rejection).rejects.toThrow(AUTOMATION_RULES_ENGINE_STRUCTURE_PERMISSION);
      expectNoWrite();
    });

    it('rejects a row change from an account that holds only the structure permission (403)', async () => {
      const desired = payload();
      desired.rows[0]!.cells[0]!.value = 'B-2';

      const rejection = handler.main(
        desired,
        handlerMeta([AUTOMATION_RULES_ENGINE_STRUCTURE_PERMISSION]),
      );

      await expect(rejection).rejects.toBeInstanceOf(ForbiddenException);
      await expect(rejection).rejects.toThrow(AUTOMATION_RULES_ENGINE_ROWS_PERMISSION);
      expectNoWrite();
    });

    it('accepts a row change from an account that holds only the rows permission', async () => {
      const desired = payload();
      desired.rows[0]!.cells[0]!.value = 'B-2';

      await handler.main(desired, handlerMeta([AUTOMATION_RULES_ENGINE_ROWS_PERMISSION]));

      expect(executor.main).toHaveBeenCalledTimes(1);
    });

    it('checks the permissions before it validates anything', async () => {
      const desired = payload();
      desired.name = 'Routing v2';

      await expect(handler.main(desired, handlerMeta([]))).rejects.toBeInstanceOf(
        ForbiddenException,
      );

      expect(catalogService.main).not.toHaveBeenCalled();
    });

    it('treats a request with no account as having no permission', async () => {
      const desired = payload();
      desired.name = 'Routing v2';

      await expect(
        handler.main(desired, { timezone: 'UTC', repositoryOptions: { auditing: null } }),
      ).rejects.toBeInstanceOf(ForbiddenException);
      expectNoWrite();
    });
  });

  describe('validation', () => {
    it('rejects an invalid payload with a translated 400 before the first write', async () => {
      const desired = payload();
      desired.rows[0]!.cells[1]!.parameters = { days: 'seven' };

      const rejection = handler.main(desired, handlerMeta());

      await expect(rejection).rejects.toMatchObject({
        response: { translation: 'automation.error.rulesEngineDefinitionParameterInvalid' },
      });
      expectNoWrite();
    });

    it('validates against the catalog read for this payload and the stored columns', async () => {
      findDefinitionService.main.mockResolvedValueOnce(stored());
      getRulesService.main.mockResolvedValue([storedRule]);

      await handler.main(payload(), handlerMeta());

      expect(catalogService.main).toHaveBeenCalledWith(
        payload(),
        expect.objectContaining({ id: 'def-1', columns: expect.any(Array) }),
        expect.anything(),
      );
    });
  });

  describe('atomicity', () => {
    it('rejects when a write fails in the middle of the plan and does not renumber or return', async () => {
      executor.main.mockRejectedValue(new Error('third rule insert failed'));

      await expect(handler.main(payload(), handlerMeta())).rejects.toThrow(
        'third rule insert failed',
      );

      expect(renumberService.main).not.toHaveBeenCalled();
      // the rejection leaves the transaction callback, so the database rolls the whole save back
      expect(findDefinitionService.main).toHaveBeenCalledTimes(1);
    });

    it('rejects when the renumbering fails, so a half-renumbered entity is never committed', async () => {
      renumberService.main.mockRejectedValue(new Error('renumber failed'));

      await expect(handler.main(payload(), handlerMeta())).rejects.toThrow('renumber failed');
    });
  });
});
