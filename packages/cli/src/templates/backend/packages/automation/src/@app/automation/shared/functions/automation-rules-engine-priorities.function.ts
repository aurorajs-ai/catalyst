/** Distance between two consecutive priorities; the first rule of an entity gets one step. */
const PRIORITY_STEP = 10;

export interface AutomationRulesEnginePriorityRow {
  id: string;
  sort: number;
  /** Not read: an inactive row keeps its slot so reactivating it never shifts the others. */
  isActive: boolean;
}

export interface AutomationRulesEnginePriorityDefinition {
  entityId: string;
  sort: number;
  rows: AutomationRulesEnginePriorityRow[];
}

/**
 * Two-level evaluation order of an entity (BR-AUTOMATION-RULES-ENGINE-027 reads the result): every
 * row of an earlier definition runs before any row of a later one, so a priority is
 * `10 × position` in the list of all rows ordered by (definition sort, row sort). Returns the
 * priority of each row id; definitions of other entities are ignored. A tie in `sort` keeps the
 * input order (the sorts are renumbered on every write, so ties never persist).
 */
export function automationRulesEnginePriorities(
  entityId: string,
  definitions: AutomationRulesEnginePriorityDefinition[],
): Map<string, number> {
  const priorities = new Map<string, number>();
  const ownDefinitions = definitions
    .filter((definition) => definition.entityId === entityId)
    .sort((first, second) => first.sort - second.sort);

  let position = 0;

  for (const definition of ownDefinitions) {
    const rows = [...definition.rows].sort((first, second) => first.sort - second.sort);

    for (const row of rows) {
      position += 1;
      priorities.set(row.id, position * PRIORITY_STEP);
    }
  }

  return priorities;
}

export interface AutomationRulesEngineStoredPriority {
  id: string;
  definitionRowId: string;
  priority: number;
}

/**
 * The writes that bring stored rules to the derived priorities: only the rules whose priority
 * differs, so an unchanged entity costs no update.
 */
export function automationRulesEnginePriorityDeltas(
  rules: AutomationRulesEngineStoredPriority[],
  priorities: Map<string, number>,
): { id: string; priority: number }[] {
  const deltas: { id: string; priority: number }[] = [];

  for (const rule of rules) {
    const priority = priorities.get(rule.definitionRowId);

    if (priority !== undefined && priority !== rule.priority) {
      deltas.push({ id: rule.id, priority });
    }
  }

  return deltas;
}
