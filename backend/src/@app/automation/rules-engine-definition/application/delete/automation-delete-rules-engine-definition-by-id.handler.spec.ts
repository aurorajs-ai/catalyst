import { AutomationRulesEngineDefinitionColumnKindEnum } from '@api/graphql.js';
import { AutomationGetRulesEngineRulesService } from '@app/automation/rules-engine-rule/application/get/automation-get-rules-engine-rules.service.js';
import {
  AutomationRulesEngineRenumberService,
  AutomationRulesEngineWritePlanExecutorService,
} from '@app/automation/shared/index.js';
import { DRIZZLE_CONNECTION } from '@aurorajs.dev/core-back';
import { NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Test } from '@nestjs/testing';
import { AutomationFindRulesEngineDefinitionByIdService } from '../find/automation-find-rules-engine-definition-by-id.service.js';
import { AutomationFindRulesEngineDefinitionService } from '../find/automation-find-rules-engine-definition.service.js';
import { AutomationDeleteRulesEngineDefinitionByIdHandler } from './automation-delete-rules-engine-definition-by-id.handler.js';
import { AutomationDeleteRulesEngineDefinitionByIdService } from './automation-delete-rules-engine-definition-by-id.service.js';

/**
 * Deleting a definition cascades (specs/rules-engine-decision-tables: "Deleting a definition"):
 * its generated rules with their conditions and actions, its cells, rows and columns, then the
 * definition, and the entity is renumbered, all in one transaction. The YAML has no cascade option
 * and the foreign keys would reject a bare delete.
 */
describe('AutomationDeleteRulesEngineDefinitionByIdHandler', () => {
  const DEFINITION_ID = 'def-1';
  const ENTITY_ID = 'entity-1';
  const tx = { marker: 'FAKE_TX_HANDLE' };
  const handlerMeta = { timezone: 'UTC', repositoryOptions: { auditing: null } };
  const txMeta = {
    ...handlerMeta,
    repositoryOptions: { ...handlerMeta.repositoryOptions, transaction: tx },
  };

  const definition = { id: DEFINITION_ID, entityId: ENTITY_ID, name: 'Routing', sort: 0 };
  /** The same definition read with its relations, as the repository returns it. */
  const stored = {
    ...definition,
    columns: [
      {
        id: 'c-code',
        kind: AutomationRulesEngineDefinitionColumnKindEnum.CONDITION,
        sort: 0,
        fieldId: 'f-code',
        operatorId: 'op-equals',
      },
      {
        id: 'c-hold',
        kind: AutomationRulesEngineDefinitionColumnKindEnum.ACTION,
        sort: 1,
        actionTypeId: 't-hold',
      },
    ],
    rows: [
      {
        id: 'r-1',
        sort: 0,
        isActive: true,
        cells: [
          { id: 'cell-1', columnId: 'c-code', value: 'A-1' },
          { id: 'cell-2', columnId: 'c-hold', parameters: { days: 7 } },
        ],
      },
      {
        id: 'r-2',
        sort: 1,
        isActive: true,
        cells: [{ id: 'cell-3', columnId: 'c-code', value: 'B-2' }],
      },
    ],
  };
  const rules = [
    {
      id: 'rule-1',
      definitionRowId: 'r-1',
      name: 'Routing',
      priority: 10,
      isActive: true,
      conditions: [{ id: 'cond-1' }],
      actions: [{ id: 'act-1' }],
    },
    {
      id: 'rule-2',
      definitionRowId: 'r-2',
      name: 'Routing',
      priority: 20,
      isActive: true,
      conditions: [{ id: 'cond-2' }],
      actions: [],
    },
  ];

  /** Every write of the cascade, in order. */
  const order: string[] = [];

  const db = { transaction: vi.fn() };
  const eventEmitter = { emit: vi.fn() };
  const deleteByIdService = { main: vi.fn() };
  const findByIdService = { main: vi.fn() };
  const findDefinitionService = { main: vi.fn() };
  const getRulesService = { main: vi.fn() };
  const executor = { main: vi.fn() };
  const renumberService = { main: vi.fn() };

  let handler: AutomationDeleteRulesEngineDefinitionByIdHandler;

  beforeEach(async () => {
    vi.clearAllMocks();
    order.length = 0;
    db.transaction.mockImplementation(async (callback: (t: unknown) => Promise<unknown>) =>
      callback(tx),
    );
    findByIdService.main.mockResolvedValue(definition);
    findDefinitionService.main.mockResolvedValue(stored);
    getRulesService.main.mockResolvedValue(rules);
    executor.main.mockImplementation(async () => {
      order.push('cascade');
    });
    deleteByIdService.main.mockImplementation(async () => {
      order.push('deleteDefinition');
    });
    renumberService.main.mockImplementation(async () => {
      order.push('renumber');
    });

    const moduleRef = await Test.createTestingModule({
      providers: [
        AutomationDeleteRulesEngineDefinitionByIdHandler,
        { provide: EventEmitter2, useValue: eventEmitter },
        { provide: DRIZZLE_CONNECTION, useValue: db },
        { provide: AutomationDeleteRulesEngineDefinitionByIdService, useValue: deleteByIdService },
        { provide: AutomationFindRulesEngineDefinitionByIdService, useValue: findByIdService },
        { provide: AutomationFindRulesEngineDefinitionService, useValue: findDefinitionService },
        { provide: AutomationGetRulesEngineRulesService, useValue: getRulesService },
        { provide: AutomationRulesEngineWritePlanExecutorService, useValue: executor },
        { provide: AutomationRulesEngineRenumberService, useValue: renumberService },
      ],
    }).compile();

    handler = moduleRef.get(AutomationDeleteRulesEngineDefinitionByIdHandler);
  });

  it('throws NotFoundException and writes nothing when the definition does not exist', async () => {
    findByIdService.main.mockResolvedValue(null);

    await expect(handler.main(DEFINITION_ID, undefined, handlerMeta)).rejects.toThrow(
      NotFoundException,
    );

    expect(db.transaction).not.toHaveBeenCalled();
    expect(deleteByIdService.main).not.toHaveBeenCalled();
  });

  it('plans the removal of every rule with its children, every cell, row and column, and nothing else', async () => {
    await handler.main(DEFINITION_ID, undefined, handlerMeta);

    const plan = executor.main.mock.calls[0]![0];

    expect(plan.deleteRules).toEqual([
      { id: 'rule-1', conditionIds: ['cond-1'], actionIds: ['act-1'] },
      { id: 'rule-2', conditionIds: ['cond-2'], actionIds: [] },
    ]);
    expect([...plan.deleteCellIds].sort((a: string, b: string) => a.localeCompare(b))).toEqual([
      'cell-1',
      'cell-2',
      'cell-3',
    ]);
    expect([...plan.deleteRowIds].sort((a: string, b: string) => a.localeCompare(b))).toEqual([
      'r-1',
      'r-2',
    ]);
    expect([...plan.deleteColumnIds].sort((a: string, b: string) => a.localeCompare(b))).toEqual([
      'c-code',
      'c-hold',
    ]);
    expect(plan.createDefinition).toBeNull();
    expect(plan.updateDefinition).toBeNull();
    expect(plan.createRules).toEqual([]);
    expect(plan.createColumns).toEqual([]);
    expect(plan.createRows).toEqual([]);
    expect(plan.createCells).toEqual([]);
    expect(plan.createConditions).toEqual([]);
    expect(plan.createActions).toEqual([]);
  });

  it('deletes the children first, then the definition, then renumbers, all on the transaction handle', async () => {
    await handler.main(DEFINITION_ID, undefined, handlerMeta);

    expect(order).toEqual(['cascade', 'deleteDefinition', 'renumber']);
    expect(db.transaction).toHaveBeenCalledTimes(1);
    expect(executor.main.mock.calls[0]![1]).toEqual(txMeta);
    expect(deleteByIdService.main).toHaveBeenCalledWith(DEFINITION_ID, undefined, txMeta);
    expect(renumberService.main).toHaveBeenCalledWith(ENTITY_ID, txMeta);
    expect(findDefinitionService.main.mock.calls[0]![2]).toEqual(txMeta);
    expect(getRulesService.main.mock.calls[0]![2]).toEqual(txMeta);
  });

  it('reads the rules of this definition only', async () => {
    await handler.main(DEFINITION_ID, undefined, handlerMeta);

    expect(getRulesService.main.mock.calls[0]![0]).toEqual({
      where: { definitionId: { eq: DEFINITION_ID } },
      relations: { conditions: true, actions: true },
    });
  });

  it('returns the deleted definition', async () => {
    const result = await handler.main(DEFINITION_ID, undefined, handlerMeta);

    expect(result).toEqual(expect.objectContaining({ id: DEFINITION_ID, name: 'Routing' }));
  });

  it('rejects when the cascade fails and neither deletes the definition nor renumbers', async () => {
    executor.main.mockRejectedValue(new Error('cascade failed'));

    await expect(handler.main(DEFINITION_ID, undefined, handlerMeta)).rejects.toThrow(
      'cascade failed',
    );

    expect(deleteByIdService.main).not.toHaveBeenCalled();
    expect(renumberService.main).not.toHaveBeenCalled();
  });
});
