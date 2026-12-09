import type { AutomationRulesEngineDefinitionColumnKindEnum } from '@api/graphql.js';

/**
 * The persisted state of one definition as the pure functions of the decision tables read it: the
 * save handler maps what the repositories return into this shape, so the functions never see
 * nullable relations or framework types.
 */
export interface AutomationRulesEnginePersistedCell {
  id: string;
  columnId: string;
  value: string | null;
  /** The list of a cell under a LIST operator; `null` when none is stored. */
  values: string[] | null;
  parameters: unknown;
}

export interface AutomationRulesEnginePersistedRow {
  id: string;
  sort: number;
  isActive: boolean;
  isStopsEvaluation: boolean;
  cells: AutomationRulesEnginePersistedCell[];
}

export interface AutomationRulesEnginePersistedColumn {
  id: string;
  kind: AutomationRulesEngineDefinitionColumnKindEnum;
  sort: number;
  fieldId: string | null;
  operatorId: string | null;
  actionTypeId: string | null;
  allowedValues: string[] | null;
}

export interface AutomationRulesEnginePersistedDefinition {
  id: string;
  entityId: string;
  name: string;
  description: string | null;
  sort: number;
  columns: AutomationRulesEnginePersistedColumn[];
  rows: AutomationRulesEnginePersistedRow[];
}

/** A generated rule with the ids of its children, which a save deletes and recreates (design D2). */
export interface AutomationRulesEnginePersistedRule {
  id: string;
  definitionRowId: string;
  name: string;
  priority: number;
  isActive: boolean;
  isStopsEvaluation: boolean;
  conditionIds: string[];
  actionIds: string[];
}
