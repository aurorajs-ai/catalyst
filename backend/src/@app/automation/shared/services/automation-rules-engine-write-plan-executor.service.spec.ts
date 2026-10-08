import { AutomationCreateRulesEngineActionService } from '@app/automation/rules-engine-action/application/create/automation-create-rules-engine-action.service.js';
import { AutomationDeleteRulesEngineActionByIdService } from '@app/automation/rules-engine-action/application/delete/automation-delete-rules-engine-action-by-id.service.js';
import { AutomationCreateRulesEngineConditionService } from '@app/automation/rules-engine-condition/application/create/automation-create-rules-engine-condition.service.js';
import { AutomationDeleteRulesEngineConditionByIdService } from '@app/automation/rules-engine-condition/application/delete/automation-delete-rules-engine-condition-by-id.service.js';
import { AutomationCreateRulesEngineDefinitionCellService } from '@app/automation/rules-engine-definition-cell/application/create/automation-create-rules-engine-definition-cell.service.js';
import { AutomationDeleteRulesEngineDefinitionCellByIdService } from '@app/automation/rules-engine-definition-cell/application/delete/automation-delete-rules-engine-definition-cell-by-id.service.js';
import { AutomationUpdateRulesEngineDefinitionCellByIdService } from '@app/automation/rules-engine-definition-cell/application/update/automation-update-rules-engine-definition-cell-by-id.service.js';
import { AutomationCreateRulesEngineDefinitionColumnService } from '@app/automation/rules-engine-definition-column/application/create/automation-create-rules-engine-definition-column.service.js';
import { AutomationDeleteRulesEngineDefinitionColumnByIdService } from '@app/automation/rules-engine-definition-column/application/delete/automation-delete-rules-engine-definition-column-by-id.service.js';
import { AutomationUpdateRulesEngineDefinitionColumnByIdService } from '@app/automation/rules-engine-definition-column/application/update/automation-update-rules-engine-definition-column-by-id.service.js';
import { AutomationCreateRulesEngineDefinitionRowService } from '@app/automation/rules-engine-definition-row/application/create/automation-create-rules-engine-definition-row.service.js';
import { AutomationDeleteRulesEngineDefinitionRowByIdService } from '@app/automation/rules-engine-definition-row/application/delete/automation-delete-rules-engine-definition-row-by-id.service.js';
import { AutomationUpdateRulesEngineDefinitionRowByIdService } from '@app/automation/rules-engine-definition-row/application/update/automation-update-rules-engine-definition-row-by-id.service.js';
import { AutomationCreateRulesEngineDefinitionService } from '@app/automation/rules-engine-definition/application/create/automation-create-rules-engine-definition.service.js';
import { AutomationUpdateRulesEngineDefinitionByIdService } from '@app/automation/rules-engine-definition/application/update/automation-update-rules-engine-definition-by-id.service.js';
import { AutomationCreateRulesEngineRuleService } from '@app/automation/rules-engine-rule/application/create/automation-create-rules-engine-rule.service.js';
import { AutomationDeleteRulesEngineRuleByIdService } from '@app/automation/rules-engine-rule/application/delete/automation-delete-rules-engine-rule-by-id.service.js';
import { AutomationUpdateRulesEngineRuleByIdService } from '@app/automation/rules-engine-rule/application/update/automation-update-rules-engine-rule-by-id.service.js';
import { Test } from '@nestjs/testing';
import type { AutomationRulesEngineWritePlan } from '../functions/automation-rules-engine-write-plan.function.js';
import { AutomationRulesEngineWritePlanExecutorService } from './automation-rules-engine-write-plan-executor.service.js';

/**
 * Applies a write plan with the generated services. The order is the contract (foreign keys reject
 * any other), and every write must carry the same handler meta so the whole save shares one
 * transaction handle (specs/rules-engine-decision-tables: "A definition is saved atomically").
 */
describe('AutomationRulesEngineWritePlanExecutorService', () => {
  /** Every service call, in order, as `<service>.<id or payload id>`. */
  const calls: string[] = [];
  const metas: unknown[] = [];

  const record =
    (label: string, pick: (args: any[]) => string, metaIndex: number) =>
    async (...args: any[]) => {
      calls.push(`${label}:${pick(args)}`);
      metas.push(args[metaIndex]);
    };
  // `restoreMocks` is on project-wide, so the implementations are applied in `beforeEach`.
  const create = (label: string) => ({
    main: vi.fn(),
    impl: record(label, ([payload]) => payload.id, 1),
  });
  const update = (label: string) => ({
    main: vi.fn(),
    impl: record(label, ([payload]) => payload.id, 2),
  });
  const remove = (label: string) => ({
    main: vi.fn(),
    impl: record(label, ([id]) => id, 2),
  });

  const services = {
    createDefinition: create('createDefinition'),
    updateDefinition: update('updateDefinition'),
    createColumn: create('createColumn'),
    updateColumn: update('updateColumn'),
    deleteColumn: remove('deleteColumn'),
    createRow: create('createRow'),
    updateRow: update('updateRow'),
    deleteRow: remove('deleteRow'),
    createCell: create('createCell'),
    updateCell: update('updateCell'),
    deleteCell: remove('deleteCell'),
    createRule: create('createRule'),
    updateRule: update('updateRule'),
    deleteRule: remove('deleteRule'),
    createCondition: create('createCondition'),
    deleteCondition: remove('deleteCondition'),
    createAction: create('createAction'),
    deleteAction: remove('deleteAction'),
  };

  const txMeta = { timezone: 'UTC', repositoryOptions: { auditing: null, transaction: { tx: 1 } } };

  const emptyPlan = (): AutomationRulesEngineWritePlan => ({
    deleteRules: [],
    deleteCellIds: [],
    deleteRowIds: [],
    deleteColumnIds: [],
    createDefinition: null,
    updateDefinition: null,
    createColumns: [],
    updateColumns: [],
    createRows: [],
    updateRows: [],
    createCells: [],
    updateCells: [],
    deleteConditionIds: [],
    deleteActionIds: [],
    createRules: [],
    updateRules: [],
    createConditions: [],
    createActions: [],
  });

  const fullPlan = (): AutomationRulesEngineWritePlan => ({
    deleteRules: [{ id: 'rule-x', conditionIds: ['cond-x'], actionIds: ['act-x'] }],
    deleteCellIds: ['cell-x'],
    deleteRowIds: ['row-x'],
    deleteColumnIds: ['col-x'],
    createDefinition: { id: 'def', entityId: 'e', name: 'n', sort: 0 },
    updateDefinition: { id: 'def', name: 'n2' },
    createColumns: [{ id: 'col-new' } as never],
    updateColumns: [{ id: 'col-up' }],
    createRows: [{ id: 'row-new' } as never],
    updateRows: [{ id: 'row-up' }],
    createCells: [{ id: 'cell-new' } as never],
    updateCells: [{ id: 'cell-up' }],
    deleteConditionIds: ['cond-old'],
    deleteActionIds: ['act-old'],
    createRules: [{ id: 'rule-new' } as never],
    updateRules: [{ id: 'rule-up' }],
    createConditions: [{ id: 'cond-new' } as never],
    createActions: [{ id: 'act-new' } as never],
  });

  let executor: AutomationRulesEngineWritePlanExecutorService;

  beforeEach(async () => {
    calls.length = 0;
    metas.length = 0;
    vi.clearAllMocks();

    for (const service of Object.values(services)) {
      service.main.mockImplementation(service.impl);
    }

    const moduleRef = await Test.createTestingModule({
      providers: [
        AutomationRulesEngineWritePlanExecutorService,
        {
          provide: AutomationCreateRulesEngineDefinitionService,
          useValue: services.createDefinition,
        },
        {
          provide: AutomationUpdateRulesEngineDefinitionByIdService,
          useValue: services.updateDefinition,
        },
        {
          provide: AutomationCreateRulesEngineDefinitionColumnService,
          useValue: services.createColumn,
        },
        {
          provide: AutomationUpdateRulesEngineDefinitionColumnByIdService,
          useValue: services.updateColumn,
        },
        {
          provide: AutomationDeleteRulesEngineDefinitionColumnByIdService,
          useValue: services.deleteColumn,
        },
        { provide: AutomationCreateRulesEngineDefinitionRowService, useValue: services.createRow },
        {
          provide: AutomationUpdateRulesEngineDefinitionRowByIdService,
          useValue: services.updateRow,
        },
        {
          provide: AutomationDeleteRulesEngineDefinitionRowByIdService,
          useValue: services.deleteRow,
        },
        {
          provide: AutomationCreateRulesEngineDefinitionCellService,
          useValue: services.createCell,
        },
        {
          provide: AutomationUpdateRulesEngineDefinitionCellByIdService,
          useValue: services.updateCell,
        },
        {
          provide: AutomationDeleteRulesEngineDefinitionCellByIdService,
          useValue: services.deleteCell,
        },
        { provide: AutomationCreateRulesEngineRuleService, useValue: services.createRule },
        { provide: AutomationUpdateRulesEngineRuleByIdService, useValue: services.updateRule },
        { provide: AutomationDeleteRulesEngineRuleByIdService, useValue: services.deleteRule },
        {
          provide: AutomationCreateRulesEngineConditionService,
          useValue: services.createCondition,
        },
        {
          provide: AutomationDeleteRulesEngineConditionByIdService,
          useValue: services.deleteCondition,
        },
        { provide: AutomationCreateRulesEngineActionService, useValue: services.createAction },
        { provide: AutomationDeleteRulesEngineActionByIdService, useValue: services.deleteAction },
      ],
    }).compile();

    executor = moduleRef.get(AutomationRulesEngineWritePlanExecutorService);
  });

  it('writes nothing for an empty plan', async () => {
    await executor.main(emptyPlan(), txMeta);

    expect(calls).toEqual([]);
  });

  it('applies the groups in the order the foreign keys require', async () => {
    await executor.main(fullPlan(), txMeta);

    expect(calls).toEqual([
      // the rule of a removed row goes before the row: its foreign key points at it
      'deleteCondition:cond-x',
      'deleteAction:act-x',
      'deleteRule:rule-x',
      // cells before the rows and columns they reference
      'deleteCell:cell-x',
      'deleteRow:row-x',
      'deleteColumn:col-x',
      // parents before children
      'createDefinition:def',
      'updateDefinition:def',
      'createColumn:col-new',
      'updateColumn:col-up',
      'createRow:row-new',
      'updateRow:row-up',
      'createCell:cell-new',
      'updateCell:cell-up',
      // the kept rules' children go before the new ones are created
      'deleteCondition:cond-old',
      'deleteAction:act-old',
      'updateRule:rule-up',
      'createRule:rule-new',
      'createCondition:cond-new',
      'createAction:act-new',
    ]);
  });

  it('hands every write the same handler meta, so all of them share the transaction', async () => {
    await executor.main(fullPlan(), txMeta);

    expect(metas).toHaveLength(calls.length);
    expect(metas.every((meta) => meta === txMeta)).toBe(true);
  });

  it('stops at the first failing write and rejects, leaving the rest unwritten', async () => {
    services.createRule.main.mockRejectedValueOnce(new Error('rule insert failed'));

    await expect(executor.main(fullPlan(), txMeta)).rejects.toThrow('rule insert failed');

    expect(calls).not.toContain('createCondition:cond-new');
    expect(calls).not.toContain('createAction:act-new');
  });
});
