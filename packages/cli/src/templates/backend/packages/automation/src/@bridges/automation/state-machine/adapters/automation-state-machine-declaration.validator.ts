import type { AutomationStateMachineDeclaration } from '../ports/index.js';

/**
 * Validates a consumer's declaration before the registrar writes anything. Pure: throws a plain
 * `Error` naming the machine and the offending entry. The error is born in the consumer's own
 * declaration and must be seen at boot, so it is deliberately not a translated API error.
 */
export function assertValidAutomationStateMachineDeclaration(
  declaration: AutomationStateMachineDeclaration,
): void {
  const { entityType, field } = declaration;
  const fail = (reason: string): never => {
    throw new Error(`Invalid state machine declaration for "${entityType}": ${reason}`);
  };

  if (!field || field.trim() === '') fail('field is required: the consumer always declares it');

  const categoryCodes = new Set<string>();

  for (const category of declaration.categories) {
    if (categoryCodes.has(category.code)) {
      fail(`category code "${category.code}" is declared more than once`);
    }

    categoryCodes.add(category.code);
  }

  const states = [
    ...declaration.minimumStates,
    ...(declaration.initialConfiguration?.states ?? []),
  ];
  const stateCodes = new Set<string>();

  for (const state of states) {
    if (stateCodes.has(state.code)) {
      fail(`state code "${state.code}" is declared more than once`);
    }

    stateCodes.add(state.code);

    if (!categoryCodes.has(state.categoryCode)) {
      fail(`state "${state.code}" references unknown category "${state.categoryCode}"`);
    }
  }

  const initialCodes = states.filter((state) => state.isInitial).map((state) => state.code);

  if (initialCodes.length !== 1) {
    fail(
      `exactly one initial state is required, found ${
        initialCodes.length === 0 ? 'none' : initialCodes.map((code) => `"${code}"`).join(', ')
      }`,
    );
  }

  for (const transition of declaration.initialConfiguration?.transitions ?? []) {
    for (const code of [transition.fromCode, transition.toCode]) {
      if (!stateCodes.has(code)) {
        fail(
          `transition "${transition.fromCode}" -> "${transition.toCode}" references unknown state "${code}"`,
        );
      }
    }
  }
}
