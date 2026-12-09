/** Separates the state field from the state code in the stored `MOVE_TO_STATE` parameter. */
export const STATE_CODE_SEPARATOR = ':';

/**
 * Builds the value `MOVE_TO_STATE` stores in `stateCode`: `<field>:<state code>`.
 *
 * @rule BR-AUTOMATION-RULES-ENGINE-031
 */
export function joinAutomationRulesEngineStateCode(field: string, code: string): string {
  return `${field}${STATE_CODE_SEPARATOR}${code}`;
}

/**
 * Splits a stored `stateCode` on the FIRST separator, so a state code may itself hold one. Returns
 * `null` when the value has no separator or either side is empty: the framework infers no field.
 *
 * @rule BR-AUTOMATION-RULES-ENGINE-031
 */
export function splitAutomationRulesEngineStateCode(
  value: string,
): { field: string; code: string } | null {
  const index = value.indexOf(STATE_CODE_SEPARATOR);

  if (index <= 0 || index === value.length - 1) {
    return null;
  }

  return { field: value.slice(0, index), code: value.slice(index + 1) };
}
