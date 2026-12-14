/**
 * Pure projection of a rules-engine decision: the `facts` and `rules` JSON the engine records, as a
 * frozen copy, into the values the list and the detail show. No Angular imports on purpose.
 *
 * The JSON is typed `JSON` by the API, so every read is narrowed defensively: a missing or
 * malformed part becomes empty, never an error. Recorded ids (rule, definition, row) are never
 * resolved against the current configuration.
 */
import { type WhereClause } from '@aurora';

const NIL_UUID = '00000000-0000-0000-0000-000000000000';
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const asRecords = (value: unknown): Record<string, unknown>[] =>
  Array.isArray(value) ? value.filter(isRecord) : [];

const asText = (value: unknown): string => (typeof value === 'string' ? value : '');

/** Names of the rules that matched, in recorded order, for the list column. */
export const matchedRuleNames = (rules: unknown): string[] =>
  asRecords(rules)
    .filter((rule) => rule['isMatched'] === true && asText(rule['ruleName']) !== '')
    .map((rule) => asText(rule['ruleName']));

/**
 * The item filter is an exact match: `itemId` is a uuid column and `iLike` on it fails in Postgres
 * (`operator does not exist: uuid ~~* unknown`). Every leaf on `itemId` of the compiled `where`
 * becomes `eq` on the trimmed value; a value that is not a complete uuid becomes `eq` on the nil
 * uuid, which no generated id equals, so the list is empty instead of failing.
 *
 * It works on the compiled `where` because `resolveFilter` only reaches custom-field leaves.
 */
export const restrictItemIdFilterToExactMatch = (
  where: WhereClause | undefined,
): WhereClause | undefined => {
  if (where === undefined) return undefined;
  return Object.fromEntries(
    Object.entries(where).map(([key, child]) => {
      if (key === 'and' || key === 'or') {
        return [
          key,
          (child as WhereClause[]).map((item) => restrictItemIdFilterToExactMatch(item)),
        ];
      }
      if (key === 'not') return [key, restrictItemIdFilterToExactMatch(child as WhereClause)];
      if (key === 'itemId' && isRecord(child)) {
        const raw = child['eq'] ?? child['iLike'];
        const value = String(raw ?? '')
          .replace(/^%|%$/g, '')
          .trim();
        return [key, { eq: UUID_PATTERN.test(value) ? value : NIL_UUID }];
      }
      return [key, child];
    }),
  ) as WhereClause;
};

/** A recorded value as text: lists keep all their elements, objects are serialized. */
const formatValue = (value: unknown): string => {
  if (value === null || value === undefined) return '';
  if (Array.isArray(value)) return value.map(formatValue).join(', ');
  if (typeof value === 'object') return JSON.stringify(value);
  return String(value);
};

const errorMessageOf = (error: unknown): string | null =>
  isRecord(error) && typeof error['message'] === 'string' ? error['message'] : null;

export interface DecisionFact {
  fieldCode: string;
  /** The value as text; null when the fact was stored as null. */
  value: string | null;
  hasValue: boolean;
}

export interface DecisionCondition {
  fieldCode: string;
  operatorCode: string;
  /** The value, or the values of a list operator joined by a comma. */
  operand: string;
  /** The fact the condition read; null when it is absent from the facts or was stored as null. */
  fact: string | null;
  /** False when the field is absent from the facts ("not resolved"). */
  hasFact: boolean;
  outcome: string;
  errorMessage: string | null;
}

export interface DecisionActionParameter {
  name: string;
  value: string;
}

export interface DecisionAction {
  actionTypeCode: string;
  sort: number | null;
  parameters: DecisionActionParameter[];
  status: string;
  errorMessage: string | null;
}

export interface DecisionRule {
  ruleId: string | null;
  ruleName: string;
  priority: number | null;
  isMatched: boolean;
  /** True on the one rule the evaluation stopped at. */
  isStoppedAt: boolean;
  conditions: DecisionCondition[];
  actions: DecisionAction[];
}

/** Every fact the step resolved, as a field code with its value. */
export const projectFacts = (facts: unknown): DecisionFact[] =>
  isRecord(facts)
    ? Object.entries(facts).map(([fieldCode, value]) => ({
        fieldCode,
        value: value === null || value === undefined ? null : formatValue(value),
        hasValue: value !== null && value !== undefined,
      }))
    : [];

const projectCondition = (
  condition: Record<string, unknown>,
  facts: Record<string, unknown>,
): DecisionCondition => {
  const fieldCode = asText(condition['fieldCode']);
  const hasFact = Object.hasOwn(facts, fieldCode);
  const fact = facts[fieldCode];
  const values = condition['values'];
  return {
    fieldCode,
    operatorCode: asText(condition['operatorCode']),
    operand:
      Array.isArray(values) && values.length > 0
        ? formatValue(values)
        : formatValue(condition['value']),
    fact: hasFact && fact !== null && fact !== undefined ? formatValue(fact) : null,
    hasFact,
    outcome: asText(condition['outcome']),
    errorMessage: errorMessageOf(condition['error']),
  };
};

const projectAction = (action: Record<string, unknown>): DecisionAction => ({
  actionTypeCode: asText(action['actionTypeCode']),
  sort: typeof action['sort'] === 'number' ? action['sort'] : null,
  parameters: isRecord(action['parameters'])
    ? Object.entries(action['parameters']).map(([name, value]) => ({
        name,
        value: formatValue(value),
      }))
    : [],
  status: asText(action['status']),
  errorMessage: errorMessageOf(action['error']),
});

/** Every evaluated rule of the decision in recorded order, matched or not. */
export const projectRules = (decision: {
  facts: unknown;
  rules: unknown;
  stoppedAtRuleId?: string | null;
}): DecisionRule[] => {
  const facts = isRecord(decision.facts) ? decision.facts : {};
  return asRecords(decision.rules).map((rule) => {
    const ruleId = typeof rule['ruleId'] === 'string' ? rule['ruleId'] : null;
    return {
      ruleId,
      ruleName: asText(rule['ruleName']),
      priority: typeof rule['priority'] === 'number' ? rule['priority'] : null,
      isMatched: rule['isMatched'] === true,
      isStoppedAt: ruleId !== null && ruleId === (decision.stoppedAtRuleId ?? null),
      conditions: asRecords(rule['conditions']).map((condition) =>
        projectCondition(condition, facts),
      ),
      actions: asRecords(rule['actions']).map(projectAction),
    };
  });
};
