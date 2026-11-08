import type { AutomationStateMachineDeclaration } from '../ports/index.js';
import { assertValidAutomationStateMachineDeclaration } from './automation-state-machine-declaration.validator.js';

/** A declaration that satisfies every rule; each test breaks exactly one of them. */
function validDeclaration(): AutomationStateMachineDeclaration {
  return {
    entityType: 'FixtureStatefulItem',
    field: 'stateId',
    label: 'Stateful items',
    categories: [
      { code: 'ENTRY', label: 'Entry' },
      { code: 'ERROR', label: 'Error' },
    ],
    minimumStates: [
      {
        code: 'RECEIVED',
        nameI18n: { es: 'Recibido', en: 'Received' },
        categoryCode: 'ENTRY',
        isInitial: true,
      },
      { code: 'FAILED', nameI18n: { es: 'Fallido', en: 'Failed' }, categoryCode: 'ERROR' },
    ],
    initialConfiguration: {
      states: [
        { code: 'ON_HOLD', nameI18n: { es: 'En espera', en: 'On hold' }, categoryCode: 'ENTRY' },
      ],
      transitions: [{ fromCode: 'FAILED', toCode: 'RECEIVED', isAutomatic: false }],
    },
  };
}

describe('assertValidAutomationStateMachineDeclaration', () => {
  it('accepts a consistent declaration', () => {
    expect(() => assertValidAutomationStateMachineDeclaration(validDeclaration())).not.toThrow();
  });

  it('accepts a declaration with no initial configuration', () => {
    const declaration = validDeclaration();
    delete declaration.initialConfiguration;

    expect(() => assertValidAutomationStateMachineDeclaration(declaration)).not.toThrow();
  });

  it.each(['', '   '])('rejects a blank field %j: the consumer always declares it', (field) => {
    const declaration = validDeclaration();
    declaration.field = field;

    expect(() => assertValidAutomationStateMachineDeclaration(declaration)).toThrow(
      /FixtureStatefulItem.*field/,
    );
  });

  it('rejects two initial states naming the machine', () => {
    const declaration = validDeclaration();
    declaration.initialConfiguration!.states[0].isInitial = true;

    expect(() => assertValidAutomationStateMachineDeclaration(declaration)).toThrow(
      /FixtureStatefulItem.*exactly one initial state.*RECEIVED.*ON_HOLD/,
    );
  });

  it('rejects a declaration with no initial state', () => {
    const declaration = validDeclaration();
    declaration.minimumStates[0].isInitial = false;

    expect(() => assertValidAutomationStateMachineDeclaration(declaration)).toThrow(
      /FixtureStatefulItem.*exactly one initial state.*found none/,
    );
  });

  it('rejects a state code declared twice, across minimum and configured states', () => {
    const declaration = validDeclaration();
    declaration.initialConfiguration!.states[0].code = 'FAILED';

    expect(() => assertValidAutomationStateMachineDeclaration(declaration)).toThrow(
      /FixtureStatefulItem.*state code "FAILED"/,
    );
  });

  it('rejects a category code declared twice', () => {
    const declaration = validDeclaration();
    declaration.categories.push({ code: 'ERROR', label: 'Error again' });

    expect(() => assertValidAutomationStateMachineDeclaration(declaration)).toThrow(
      /FixtureStatefulItem.*category code "ERROR"/,
    );
  });

  it('rejects a state that references an unknown category, naming the state', () => {
    const declaration = validDeclaration();
    declaration.initialConfiguration!.states[0].categoryCode = 'MISSING';

    expect(() => assertValidAutomationStateMachineDeclaration(declaration)).toThrow(
      /FixtureStatefulItem.*state "ON_HOLD".*unknown category "MISSING"/,
    );
  });

  it('rejects a transition whose from state is unknown, naming the edge', () => {
    const declaration = validDeclaration();
    declaration.initialConfiguration!.transitions[0].fromCode = 'GHOST';

    expect(() => assertValidAutomationStateMachineDeclaration(declaration)).toThrow(
      /FixtureStatefulItem.*transition "GHOST" -> "RECEIVED".*unknown state "GHOST"/,
    );
  });

  it('rejects a transition whose to state is unknown', () => {
    const declaration = validDeclaration();
    declaration.initialConfiguration!.transitions[0].toCode = 'GHOST';

    expect(() => assertValidAutomationStateMachineDeclaration(declaration)).toThrow(
      /FixtureStatefulItem.*transition "FAILED" -> "GHOST".*unknown state "GHOST"/,
    );
  });
});
