import {
  AutomationRulesEngineDefinitionColumnKindEnum,
  type AutomationSaveRulesEngineDefinitionInput,
} from '@api/graphql.js';
import {
  AUTOMATION_RULES_ENGINE_ROWS_PERMISSION,
  AUTOMATION_RULES_ENGINE_STRUCTURE_PERMISSION,
  automationRulesEngineDefinitionMissingPermissions,
  automationRulesEngineDefinitionPermissionParts,
} from './automation-rules-engine-definition-permission-parts.function.js';
import type { AutomationRulesEnginePersistedDefinition } from './automation-rules-engine-definition.types.js';

/**
 * Which part of the two-permission model a save touches (specs/rules-engine-decision-tables:
 * "Structure and rows are guarded by two permissions"; design D10).
 */
describe('automationRulesEngineDefinitionPermissionParts', () => {
  const persisted: AutomationRulesEnginePersistedDefinition = {
    id: 'def-1',
    entityId: 'entity-1',
    name: 'Routing',
    description: 'Routes by code',
    sort: 0,
    columns: [
      {
        id: 'col-code',
        kind: AutomationRulesEngineDefinitionColumnKindEnum.CONDITION,
        sort: 0,
        fieldId: 'field-code',
        operatorId: 'op-equals',
        actionTypeId: null,
        allowedValues: ['A-1', 'B-2'],
      },
      {
        id: 'col-hold',
        kind: AutomationRulesEngineDefinitionColumnKindEnum.ACTION,
        sort: 1,
        fieldId: null,
        operatorId: null,
        actionTypeId: 'type-hold',
        allowedValues: null,
      },
    ],
    rows: [
      {
        id: 'row-1',
        sort: 0,
        isActive: true,
        isStopsEvaluation: false,
        cells: [
          { id: 'cell-1', columnId: 'col-code', value: 'A-1', values: null, parameters: null },
          {
            id: 'cell-2',
            columnId: 'col-hold',
            value: null,
            values: null,
            parameters: { days: 7 },
          },
        ],
      },
      { id: 'row-2', sort: 1, isActive: true, isStopsEvaluation: false, cells: [] },
    ],
  };

  /** The payload that re-sends `persisted` untouched; each test edits a copy. */
  const unchangedPayload = (): AutomationSaveRulesEngineDefinitionInput => ({
    id: 'def-1',
    entityId: 'entity-1',
    name: 'Routing',
    description: 'Routes by code',
    columns: [
      {
        id: 'col-code',
        kind: AutomationRulesEngineDefinitionColumnKindEnum.CONDITION,
        fieldId: 'field-code',
        operatorId: 'op-equals',
        actionTypeId: null,
        allowedValues: ['A-1', 'B-2'],
      },
      {
        id: 'col-hold',
        kind: AutomationRulesEngineDefinitionColumnKindEnum.ACTION,
        fieldId: null,
        operatorId: null,
        actionTypeId: 'type-hold',
        allowedValues: null,
      },
    ],
    rows: [
      {
        id: 'row-1',
        isActive: true,
        isStopsEvaluation: false,
        cells: [
          { columnId: 'col-code', value: 'A-1', values: null, parameters: null },
          { columnId: 'col-hold', value: null, values: null, parameters: { days: 7 } },
        ],
      },
      { id: 'row-2', isActive: true, isStopsEvaluation: false, cells: [] },
    ],
  });

  it('touches nothing when the payload equals the persisted state', () => {
    expect(automationRulesEngineDefinitionPermissionParts(persisted, unchangedPayload())).toEqual({
      structure: false,
      rows: false,
    });
  });

  it('counts a changed name as structure only', () => {
    const payload = { ...unchangedPayload(), name: 'Routing v2' };

    expect(automationRulesEngineDefinitionPermissionParts(persisted, payload)).toEqual({
      structure: true,
      rows: false,
    });
  });

  it('counts a changed description as structure only', () => {
    const payload = { ...unchangedPayload(), description: 'Routes by code and region' };

    expect(automationRulesEngineDefinitionPermissionParts(persisted, payload)).toEqual({
      structure: true,
      rows: false,
    });
  });

  it('counts adding and clearing a description as structure', () => {
    const cleared = { ...unchangedPayload(), description: null };
    const added = { ...unchangedPayload(), description: 'Now documented' };
    const withoutDescription = { ...persisted, description: null };

    expect(automationRulesEngineDefinitionPermissionParts(persisted, cleared).structure).toBe(true);
    expect(automationRulesEngineDefinitionPermissionParts(withoutDescription, added).structure).toBe(
      true,
    );
  });

  it('does not count a missing description as a change when none is stored', () => {
    const withoutDescription = { ...persisted, description: null };
    const omitted = { ...unchangedPayload() };
    delete omitted.description;

    expect(automationRulesEngineDefinitionPermissionParts(withoutDescription, omitted)).toEqual({
      structure: false,
      rows: false,
    });
    expect(
      automationRulesEngineDefinitionPermissionParts(withoutDescription, {
        ...omitted,
        description: null,
      }),
    ).toEqual({ structure: false, rows: false });
  });

  it('counts an added column without cells as structure only', () => {
    const payload = unchangedPayload();
    payload.columns.push({
      id: 'col-new',
      kind: AutomationRulesEngineDefinitionColumnKindEnum.CONDITION,
      fieldId: 'field-channel',
      operatorId: 'op-exists',
    });

    expect(automationRulesEngineDefinitionPermissionParts(persisted, payload)).toEqual({
      structure: true,
      rows: false,
    });
  });

  it('counts a changed allowed-values list as structure only', () => {
    const payload = unchangedPayload();
    payload.columns[0]!.allowedValues = ['A-1'];

    expect(automationRulesEngineDefinitionPermissionParts(persisted, payload)).toEqual({
      structure: true,
      rows: false,
    });
  });

  it('counts a reordered column as structure only', () => {
    const payload = unchangedPayload();
    payload.columns.reverse();

    expect(automationRulesEngineDefinitionPermissionParts(persisted, payload)).toEqual({
      structure: true,
      rows: false,
    });
  });

  it('counts deleting a column, with its cells, as structure only', () => {
    const payload = unchangedPayload();
    payload.columns = payload.columns.filter((column) => column.id !== 'col-hold');
    payload.rows[0]!.cells = payload.rows[0]!.cells.filter((cell) => cell.columnId !== 'col-hold');

    expect(automationRulesEngineDefinitionPermissionParts(persisted, payload)).toEqual({
      structure: true,
      rows: false,
    });
  });

  it('counts an edited cell as rows only', () => {
    const payload = unchangedPayload();
    payload.rows[0]!.cells[0]!.value = 'B-2';

    expect(automationRulesEngineDefinitionPermissionParts(persisted, payload)).toEqual({
      structure: false,
      rows: true,
    });
  });

  describe('a cell holding a list of values', () => {
    /** The stored state with the code cell of row-1 holding a list, and the payload that re-sends it. */
    const withListCell = () => {
      const stored: AutomationRulesEnginePersistedDefinition = {
        ...persisted,
        rows: persisted.rows.map((row) =>
          row.id === 'row-1'
            ? {
                ...row,
                cells: row.cells.map((cell) =>
                  cell.id === 'cell-1' ? { ...cell, value: null, values: ['A-1', 'A-2'] } : cell,
                ),
              }
            : row,
        ),
      };
      const payload = unchangedPayload();
      payload.rows[0]!.cells[0] = { columnId: 'col-code', values: ['A-1', 'A-2'] };

      return { stored, payload };
    };

    it('needs no rows permission when the list is identical', () => {
      const { stored, payload } = withListCell();

      expect(automationRulesEngineDefinitionPermissionParts(stored, payload)).toEqual({
        structure: false,
        rows: false,
      });
    });

    it('counts a save that only edits an element of the list as rows only', () => {
      const { stored, payload } = withListCell();
      payload.rows[0]!.cells[0]!.values = ['A-1', 'A-9'];

      expect(automationRulesEngineDefinitionPermissionParts(stored, payload)).toEqual({
        structure: false,
        rows: true,
      });
    });

    it('counts a save that only reorders the list as rows only', () => {
      const { stored, payload } = withListCell();
      payload.rows[0]!.cells[0]!.values = ['A-2', 'A-1'];

      expect(automationRulesEngineDefinitionPermissionParts(stored, payload)).toEqual({
        structure: false,
        rows: true,
      });
    });

    it('counts a list added to a cell that stored none as rows only', () => {
      const payload = unchangedPayload();
      payload.rows[0]!.cells[0] = { columnId: 'col-code', values: ['A-1'] };

      expect(automationRulesEngineDefinitionPermissionParts(persisted, payload)).toEqual({
        structure: false,
        rows: true,
      });
    });
  });

  it('counts edited action parameters as rows only', () => {
    const payload = unchangedPayload();
    payload.rows[0]!.cells[1]!.parameters = { days: 9 };

    expect(automationRulesEngineDefinitionPermissionParts(persisted, payload)).toEqual({
      structure: false,
      rows: true,
    });
  });

  it('counts a cell that becomes empty as rows only', () => {
    const payload = unchangedPayload();
    payload.rows[0]!.cells = [payload.rows[0]!.cells[1]!];

    expect(automationRulesEngineDefinitionPermissionParts(persisted, payload)).toEqual({
      structure: false,
      rows: true,
    });
  });

  it('counts a filled cell in a column added by the same save as both parts', () => {
    const payload = unchangedPayload();
    payload.columns.push({
      id: 'col-new',
      kind: AutomationRulesEngineDefinitionColumnKindEnum.CONDITION,
      fieldId: 'field-channel',
      operatorId: 'op-equals',
    });
    payload.rows[1]!.cells.push({ columnId: 'col-new', value: 'WEB' });

    expect(automationRulesEngineDefinitionPermissionParts(persisted, payload)).toEqual({
      structure: true,
      rows: true,
    });
  });

  it('counts the active flag, a removed row and a reordered row as rows only', () => {
    const deactivated = unchangedPayload();
    deactivated.rows[1]!.isActive = false;
    const removed = unchangedPayload();
    removed.rows.pop();
    const reordered = unchangedPayload();
    reordered.rows.reverse();

    for (const payload of [deactivated, removed, reordered]) {
      expect(automationRulesEngineDefinitionPermissionParts(persisted, payload)).toEqual({
        structure: false,
        rows: true,
      });
    }
  });

  it('counts a toggled stop flag as rows only, and an unchanged one as nothing', () => {
    const toggled = unchangedPayload();
    toggled.rows[1]!.isStopsEvaluation = true;

    expect(automationRulesEngineDefinitionPermissionParts(persisted, toggled)).toEqual({
      structure: false,
      rows: true,
    });
    expect(automationRulesEngineDefinitionPermissionParts(persisted, unchangedPayload())).toEqual({
      structure: false,
      rows: false,
    });
  });

  it('needs both parts for a new definition that carries rows', () => {
    expect(automationRulesEngineDefinitionPermissionParts(null, unchangedPayload())).toEqual({
      structure: true,
      rows: true,
    });
  });

  it('needs the structure part only for a new definition without rows', () => {
    expect(
      automationRulesEngineDefinitionPermissionParts(null, { ...unchangedPayload(), rows: [] }),
    ).toEqual({ structure: true, rows: false });
  });
});

describe('automationRulesEngineDefinitionMissingPermissions', () => {
  it('names the permission of every part the account lacks', () => {
    expect(
      automationRulesEngineDefinitionMissingPermissions({ structure: true, rows: true }, []),
    ).toEqual([
      AUTOMATION_RULES_ENGINE_STRUCTURE_PERMISSION,
      AUTOMATION_RULES_ENGINE_ROWS_PERMISSION,
    ]);
  });

  it('names only the part that is changed and not granted', () => {
    expect(
      automationRulesEngineDefinitionMissingPermissions({ structure: true, rows: false }, [
        AUTOMATION_RULES_ENGINE_ROWS_PERMISSION,
      ]),
    ).toEqual([AUTOMATION_RULES_ENGINE_STRUCTURE_PERMISSION]);
  });

  it('names nothing when every changed part is granted or nothing changes', () => {
    expect(
      automationRulesEngineDefinitionMissingPermissions({ structure: false, rows: true }, [
        AUTOMATION_RULES_ENGINE_ROWS_PERMISSION,
      ]),
    ).toEqual([]);
    expect(
      automationRulesEngineDefinitionMissingPermissions({ structure: false, rows: false }, []),
    ).toEqual([]);
  });

  it('uses the two generated permission names of design D10', () => {
    expect(AUTOMATION_RULES_ENGINE_STRUCTURE_PERMISSION).toBe(
      'automation.rulesEngineDefinition.update',
    );
    expect(AUTOMATION_RULES_ENGINE_ROWS_PERMISSION).toBe(
      'automation.rulesEngineDefinitionRow.update',
    );
  });
});
