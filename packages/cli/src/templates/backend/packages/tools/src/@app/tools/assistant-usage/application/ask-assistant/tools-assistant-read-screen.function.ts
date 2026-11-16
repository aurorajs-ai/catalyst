import type {
  ToolsAssistantModelScreen,
  ToolsAssistantModelScreenAction,
  ToolsAssistantModelScreenFact,
  ToolsAssistantModelScreenStatus,
  ToolsAssistantModelScreenTable,
} from '../../domain/tools-assistant-model.port.js';
import { toolsAssistantInvalidScreen } from './tools-assistant-errors.function.js';

/**
 * Bounds of the screen context, in items and characters. Exceeding one REJECTS the question and
 * never truncates: a truncated screen would make the assistant answer confidently from a partial
 * view, and the screen that produced too much would never be fixed. Constants, not key-value: no
 * one has needed to tune them.
 *
 * `rows` is sized by the invoice review screen, the only contributor today:
 * - `rowLabelMaxLength` 600 = a line description of 510 characters (`varchar(510)`) + the `n. `
 *   numbering prefix, with margin.
 * - `maxWarnings` 10: a line is one row carrying the warnings of all its taxes, and each tax can
 *   carry a few independent warnings (4 for two taxes today), so 10 leaves room for more taxes.
 * - `warningMaxLength` 450 = the tax label prefix `<tax label>: ` (128 name or label + space +
 *   `-999.99%` = 137, + `: ` = 139) + 300 for the longest warning text (templates are under 130
 *   characters; the rest is for the amounts and a longer translation).
 */
export const TOOLS_ASSISTANT_SCREEN_LIMITS = {
  screenId: { maxLength: 100, pattern: /^[a-z0-9-]+\.[a-z0-9-]+$/ },
  status: { labelMaxLength: 100 },
  issues: { maxItems: 20, textMaxLength: 200 },
  actions: {
    maxItems: 20,
    labelMaxLength: 100,
    missingConditionsMaxItems: 8,
    conditionMaxLength: 200,
  },
  facts: { maxItems: 40, labelMaxLength: 100, valueMaxLength: 500 },
  rows: {
    maxTables: 3,
    tableLabelMaxLength: 100,
    maxCount: 100000,
    maxWarnedRows: 50,
    rowLabelMaxLength: 600,
    maxWarnings: 10,
    warningMaxLength: 450,
  },
} as const;

const L = TOOLS_ASSISTANT_SCREEN_LIMITS;

/**
 * Narrows the `screen` of an ask payload for both transports (REST has no class-validator) and
 * enforces `TOOLS_ASSISTANT_SCREEN_LIMITS`. `null` or absent means the screen publishes nothing.
 * Throws an invalid-screen error naming the first offending section.
 */
export function toolsAssistantReadScreen(value: unknown): ToolsAssistantModelScreen | null {
  if (value === undefined || value === null) return null;
  if (!isRecord(value, ['screenId', 'status', 'issues', 'actions', 'facts', 'rows'])) {
    throw toolsAssistantInvalidScreen('screen');
  }

  const { screenId } = value;
  if (
    typeof screenId !== 'string' ||
    screenId.length > L.screenId.maxLength ||
    !L.screenId.pattern.test(screenId)
  ) {
    throw toolsAssistantInvalidScreen('screenId');
  }

  const screen: ToolsAssistantModelScreen = { screenId };
  const status = readSection('status', value.status, readStatus);
  const issues = readSection('issues', value.issues, readIssues);
  const actions = readSection('actions', value.actions, readActions);
  const facts = readSection('facts', value.facts, readFacts);
  const rows = readSection('rows', value.rows, readTables);
  if (status) screen.status = status;
  if (issues) screen.issues = issues;
  if (actions) screen.actions = actions;
  if (facts) screen.facts = facts;
  if (rows) screen.rows = rows;
  return screen;
}

// A section that is absent or null is simply not published; any other failure names the section.
function readSection<T>(
  section: string,
  value: unknown,
  read: (value: unknown) => T | null,
): T | null {
  if (value === undefined || value === null) return null;
  const result = read(value);
  if (result === null) throw toolsAssistantInvalidScreen(section);
  return result;
}

function readStatus(value: unknown): ToolsAssistantModelScreenStatus | null {
  if (!isRecord(value, ['label']) || !isText(value.label, 1, L.status.labelMaxLength)) return null;
  return { label: value.label };
}

function readIssues(value: unknown): string[] | null {
  return isTextList(value, 0, L.issues.maxItems, 1, L.issues.textMaxLength) ? value : null;
}

function readActions(value: unknown): ToolsAssistantModelScreenAction[] | null {
  if (!Array.isArray(value) || value.length > L.actions.maxItems) return null;
  const actions: ToolsAssistantModelScreenAction[] = [];
  for (const item of value) {
    if (
      !isRecord(item, ['label', 'available', 'missingConditions']) ||
      !isText(item.label, 1, L.actions.labelMaxLength) ||
      typeof item.available !== 'boolean' ||
      !isTextList(
        item.missingConditions,
        0,
        L.actions.missingConditionsMaxItems,
        1,
        L.actions.conditionMaxLength,
      )
    ) {
      return null;
    }
    actions.push({
      label: item.label,
      available: item.available,
      missingConditions: item.missingConditions,
    });
  }
  return actions;
}

function readFacts(value: unknown): ToolsAssistantModelScreenFact[] | null {
  if (!Array.isArray(value) || value.length > L.facts.maxItems) return null;
  const facts: ToolsAssistantModelScreenFact[] = [];
  for (const item of value) {
    if (
      !isRecord(item, ['label', 'value']) ||
      !isText(item.label, 1, L.facts.labelMaxLength) ||
      !isText(item.value, 0, L.facts.valueMaxLength)
    ) {
      return null;
    }
    facts.push({ label: item.label, value: item.value });
  }
  return facts;
}

function readTables(value: unknown): ToolsAssistantModelScreenTable[] | null {
  if (!Array.isArray(value) || value.length > L.rows.maxTables) return null;
  const tables: ToolsAssistantModelScreenTable[] = [];
  for (const table of value) {
    if (
      !isRecord(table, ['label', 'count', 'rows']) ||
      !isText(table.label, 1, L.rows.tableLabelMaxLength) ||
      typeof table.count !== 'number' ||
      !Number.isInteger(table.count) ||
      table.count < 0 ||
      table.count > L.rows.maxCount ||
      !Array.isArray(table.rows) ||
      table.rows.length > L.rows.maxWarnedRows
    ) {
      return null;
    }
    const rows: ToolsAssistantModelScreenTable['rows'] = [];
    for (const row of table.rows) {
      if (
        !isRecord(row, ['label', 'warnings']) ||
        !isText(row.label, 1, L.rows.rowLabelMaxLength) ||
        !isTextList(row.warnings, 1, L.rows.maxWarnings, 1, L.rows.warningMaxLength)
      ) {
        return null;
      }
      rows.push({ label: row.label, warnings: row.warnings });
    }
    tables.push({ label: table.label, count: table.count, rows });
  }
  return tables;
}

// The vocabulary is closed: a key outside `keys` rejects the value instead of being dropped, so a
// REST client (no class-validator) learns about it the same way a GraphQL client does.
const isRecord = (value: unknown, keys: readonly string[]): value is Record<string, unknown> =>
  typeof value === 'object' &&
  value !== null &&
  !Array.isArray(value) &&
  Object.keys(value).every((key) => keys.includes(key));

const isText = (value: unknown, min: number, max: number): value is string =>
  typeof value === 'string' && value.length >= min && value.length <= max;

const isTextList = (
  value: unknown,
  minItems: number,
  maxItems: number,
  minLength: number,
  maxLength: number,
): value is string[] =>
  Array.isArray(value) &&
  value.length >= minItems &&
  value.length <= maxItems &&
  value.every((item) => isText(item, minLength, maxLength));
