import {
  AUTOMATION_RULES_ENGINE_MOVE_TO_STATE_CODE,
  AUTOMATION_RULES_ENGINE_VALUE_KIND,
  type AutomationRulesEngineEntityDeclaration,
  type AutomationRulesEngineOperatorDeclaration,
  type AutomationRulesEngineOptionsResolver,
  type AutomationRulesEngineParameterType,
  type AutomationRulesEngineValueKind,
  type AutomationRulesEngineValueType,
} from '../ports/index.js';

const VALUE_TYPES: readonly AutomationRulesEngineValueType[] = [
  'TEXT',
  'NUMBER',
  'OPTIONS',
  'REFERENCE',
  'BOOLEAN',
];

// Explicit, not `...VALUE_TYPES`: BOOLEAN is a field type only and must fail as a parameter type,
// while MULTILINE_TEXT is a parameter type only and must fail as a field type.
const PARAMETER_TYPES: readonly AutomationRulesEngineParameterType[] = [
  'TEXT',
  'MULTILINE_TEXT',
  'NUMBER',
  'OPTIONS',
  'REFERENCE',
  'EMAIL_LIST',
];

const VALUE_KINDS: readonly AutomationRulesEngineValueKind[] = Object.values(
  AUTOMATION_RULES_ENGINE_VALUE_KIND,
);

const TYPES_WITH_OPTIONS: readonly string[] = ['OPTIONS', 'REFERENCE'];

const isBlank = (code: string): boolean => code.trim() === '';

/**
 * Every `excludes` entry names an action the entity declares (or the built-in MOVE_TO_STATE when it
 * opts in) and never the action itself. Runs after the action loop: an exclusion may name an action
 * declared later in the list.
 *
 * @rule BR-AUTOMATION-RULES-ENGINE-033 (an exclusion is declared, never inferred, and names an
 * action of the same entity)
 */
function assertValidActionExclusions(
  declaration: AutomationRulesEngineEntityDeclaration,
  actionCodes: ReadonlySet<string>,
  fail: (reason: string) => never,
): void {
  for (const action of declaration.actions) {
    for (const excluded of action.excludes ?? []) {
      if (excluded === action.code) {
        fail(`action "${action.code}" excludes itself`);
      }

      const isBuiltInMove =
        excluded === AUTOMATION_RULES_ENGINE_MOVE_TO_STATE_CODE && !!declaration.stateMachines;

      if (!actionCodes.has(excluded) && !isBuiltInMove) {
        fail(
          `action "${action.code}" excludes "${excluded}", which is not an action the entity declares`,
        );
      }
    }
  }
}

/** The state bindings opt in to MOVE_TO_STATE: at least one, each on its own state column. */
function assertValidStateBindings(
  stateMachines: AutomationRulesEngineEntityDeclaration['stateMachines'],
  fail: (reason: string) => never,
): void {
  if (!stateMachines) return;

  if (stateMachines.length === 0) {
    fail('"stateMachines" is empty: omit it to opt out of MOVE_TO_STATE');
  }

  const boundFields = new Set<string>();

  for (const binding of stateMachines) {
    if (isBlank(binding.field)) {
      fail('a "stateMachines" binding has an empty field');
    }

    if (boundFields.has(binding.field)) {
      fail(`"stateMachines" field "${binding.field}" is declared more than once`);
    }

    boundFields.add(binding.field);
  }
}

/**
 * Validates a consumer's entity declaration before the registrar writes anything. Pure: throws a
 * plain `Error` naming the entity and the offending entry. The error is born in the consumer's own
 * declaration and must be seen at boot, so it is deliberately not a translated API error.
 */
export function assertValidAutomationRulesEngineEntityDeclaration(
  declaration: AutomationRulesEngineEntityDeclaration,
): void {
  const { entityType } = declaration;
  const fail = (reason: string): never => {
    throw new Error(`Invalid rules engine declaration for "${entityType}": ${reason}`);
  };

  if (isBlank(entityType)) {
    fail('the entity type is empty');
  }

  /** A resolver is required exactly for the types that offer options. */
  const checkResolver = (
    where: string,
    type: string,
    options: AutomationRulesEngineOptionsResolver | undefined,
  ): void => {
    const takesOptions = TYPES_WITH_OPTIONS.includes(type);

    if (takesOptions && !options) {
      fail(`${where} is of type ${type} and declares no options resolver`);
    }

    if (!takesOptions && options) {
      fail(`${where} is of type ${type} and must not declare an options resolver`);
    }
  };

  const fieldCodes = new Set<string>();

  for (const field of declaration.fields) {
    if (isBlank(field.code)) {
      fail('a field has an empty code');
    }

    if (fieldCodes.has(field.code)) {
      fail(`field code "${field.code}" is declared more than once`);
    }

    if (!VALUE_TYPES.includes(field.valueType)) {
      fail(`field "${field.code}" has a missing or unknown value type "${field.valueType}"`);
    }

    checkResolver(`field "${field.code}"`, field.valueType, field.options);

    fieldCodes.add(field.code);
  }

  assertValidStateBindings(declaration.stateMachines, fail);

  const actionCodes = new Set<string>();

  for (const action of declaration.actions) {
    if (isBlank(action.code)) {
      fail('an action has an empty code');
    }

    if (action.code === AUTOMATION_RULES_ENGINE_MOVE_TO_STATE_CODE) {
      fail(
        `action code "${action.code}" is reserved for the engine; declare "stateMachines" to opt in to it`,
      );
    }

    if (actionCodes.has(action.code)) {
      fail(`action code "${action.code}" is declared more than once`);
    }

    const parameterCodes = new Set<string>();

    for (const parameter of action.parameters ?? []) {
      const where = `action "${action.code}" parameter "${parameter.code}"`;

      if (isBlank(parameter.code)) {
        fail(`action "${action.code}" has a parameter with an empty code`);
      }

      if (parameterCodes.has(parameter.code)) {
        fail(`${where} is declared more than once`);
      }

      if (!PARAMETER_TYPES.includes(parameter.type)) {
        fail(`${where} has a missing or unknown type "${parameter.type}"`);
      }

      checkResolver(where, parameter.type, parameter.options);

      parameterCodes.add(parameter.code);
    }

    actionCodes.add(action.code);
  }

  assertValidActionExclusions(declaration, actionCodes, fail);
}

/**
 * Validates an operator declaration before the registrar writes anything: a code, a known
 * `valueKind` and a non-empty `valueTypes` list of known field value types.
 *
 * @rule BR-AUTOMATION-RULES-ENGINE-024
 */
export function assertValidAutomationRulesEngineOperatorDeclaration(
  declaration: AutomationRulesEngineOperatorDeclaration,
): void {
  if (isBlank(declaration.code)) {
    throw new Error('Invalid rules engine operator declaration: the operator code is empty');
  }

  if (!VALUE_KINDS.includes(declaration.valueKind)) {
    throw new Error(
      `Invalid rules engine operator declaration: operator "${declaration.code}" has a missing or unknown valueKind "${declaration.valueKind}"`,
    );
  }

  const { valueTypes } = declaration;

  if (
    !Array.isArray(valueTypes) ||
    valueTypes.length === 0 ||
    !valueTypes.every((type) => VALUE_TYPES.includes(type))
  ) {
    throw new Error(
      `Invalid rules engine operator declaration: operator "${declaration.code}" has a missing, empty or unknown valueTypes ${JSON.stringify(valueTypes)}`,
    );
  }
}
