import type {
  AutomationRulesEngineEntityDeclaration,
  AutomationRulesEngineOperatorDeclaration,
} from '../ports/index.js';
import { AUTOMATION_RULES_ENGINE_MOVE_TO_STATE_CODE } from './automation-rules-engine-move-to-state.constant.js';

const isBlank = (code: string): boolean => code.trim() === '';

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

  const fieldCodes = new Set<string>();

  for (const field of declaration.fields) {
    if (isBlank(field.code)) {
      fail('a field has an empty code');
    }

    if (fieldCodes.has(field.code)) {
      fail(`field code "${field.code}" is declared more than once`);
    }

    fieldCodes.add(field.code);
  }

  const actionCodes = new Set<string>();

  for (const action of declaration.actions) {
    if (isBlank(action.code)) {
      fail('an action has an empty code');
    }

    if (action.code === AUTOMATION_RULES_ENGINE_MOVE_TO_STATE_CODE) {
      fail(
        `action code "${action.code}" is reserved for the engine; declare "stateMachine" to opt in to it`,
      );
    }

    if (actionCodes.has(action.code)) {
      fail(`action code "${action.code}" is declared more than once`);
    }

    actionCodes.add(action.code);
  }
}

export function assertValidAutomationRulesEngineOperatorDeclaration(
  declaration: AutomationRulesEngineOperatorDeclaration,
): void {
  if (isBlank(declaration.code)) {
    throw new Error('Invalid rules engine operator declaration: the operator code is empty');
  }
}
