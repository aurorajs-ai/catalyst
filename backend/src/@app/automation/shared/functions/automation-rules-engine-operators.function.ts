import type { AutomationRulesEngineOperand } from '@bridges/automation/rules-engine/index.js';

/**
 * The six built-in operators of the rules engine as plain functions (design D6). They are
 * registered through the same registrar port a consumer uses for its own operators.
 */

/** A fact exists when it is not `null`, `undefined`, an empty string or an empty array. */
export function automationRulesEngineExists(fact: unknown): boolean {
  if (fact === null || fact === undefined || fact === '') {
    return false;
  }

  return !(Array.isArray(fact) && fact.length === 0);
}

export function automationRulesEngineNotExists(fact: unknown): boolean {
  return !automationRulesEngineExists(fact);
}

/** The text form of a string, number or boolean fact; `null` for anything else. */
export function automationRulesEngineFactText(fact: unknown): string | null {
  if (typeof fact === 'string' || typeof fact === 'number' || typeof fact === 'boolean') {
    return String(fact);
  }

  return null;
}

/** Exact text match: no trimming, no case folding, `5.0` differs from `5`. */
export function automationRulesEngineEquals(
  fact: unknown,
  { value }: AutomationRulesEngineOperand,
): boolean {
  const text = automationRulesEngineFactText(fact);

  return text !== null && value !== null && text === value;
}

export function automationRulesEngineNotEquals(
  fact: unknown,
  operand: AutomationRulesEngineOperand,
): boolean {
  return !automationRulesEngineEquals(fact, operand);
}

/**
 * The fact's text, compared as EQUALS does, is one of the values; a `null` list contains nothing.
 *
 * @rule BR-AUTOMATION-RULES-ENGINE-019
 */
export function automationRulesEngineIn(
  fact: unknown,
  { values }: AutomationRulesEngineOperand,
): boolean {
  const text = automationRulesEngineFactText(fact);

  return text !== null && values !== null && values.includes(text);
}

/** @rule BR-AUTOMATION-RULES-ENGINE-019 */
export function automationRulesEngineNotIn(
  fact: unknown,
  operand: AutomationRulesEngineOperand,
): boolean {
  return !automationRulesEngineIn(fact, operand);
}
