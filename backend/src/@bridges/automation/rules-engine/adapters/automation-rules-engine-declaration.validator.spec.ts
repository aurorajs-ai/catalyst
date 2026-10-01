import type {
  AutomationRulesEngineEntityDeclaration,
  AutomationRulesEngineOperatorDeclaration,
} from '../ports/index.js';
import {
  assertValidAutomationRulesEngineEntityDeclaration,
  assertValidAutomationRulesEngineOperatorDeclaration,
} from './automation-rules-engine-declaration.validator.js';

/** A declaration that satisfies every rule; each test breaks exactly one of them. */
function validDeclaration(): AutomationRulesEngineEntityDeclaration {
  return {
    entityType: 'FixtureStatefulItem',
    label: 'Stateful items',
    fields: [
      { code: 'CODE', label: 'Code', resolve: () => 'A-1' },
      { code: 'CHANNEL', label: 'Channel', resolve: () => '1' },
    ],
    actions: [
      { code: 'RECORD_DESTINATIONS', label: 'Record destinations', execute: async () => {} },
      { code: 'FAIL', label: 'Fail', execute: async () => {} },
    ],
  };
}

describe('assertValidAutomationRulesEngineEntityDeclaration', () => {
  it('accepts a consistent declaration, with or without a state binding', () => {
    expect(() =>
      assertValidAutomationRulesEngineEntityDeclaration(validDeclaration()),
    ).not.toThrow();

    const bound = {
      ...validDeclaration(),
      stateMachine: { readStateId: () => 's', writeStateId: async () => {} },
    };

    expect(() => assertValidAutomationRulesEngineEntityDeclaration(bound)).not.toThrow();
  });

  it('accepts a declaration with no fields and no actions', () => {
    const declaration = { ...validDeclaration(), fields: [], actions: [] };

    expect(() => assertValidAutomationRulesEngineEntityDeclaration(declaration)).not.toThrow();
  });

  it('rejects an empty entity type', () => {
    const declaration = { ...validDeclaration(), entityType: '' };

    expect(() => assertValidAutomationRulesEngineEntityDeclaration(declaration)).toThrow(
      /entity type.*empty/i,
    );
  });

  it.each(['', '   '])('rejects an empty field code (%j) naming the entity', (code) => {
    const declaration = validDeclaration();
    declaration.fields[1].code = code;

    expect(() => assertValidAutomationRulesEngineEntityDeclaration(declaration)).toThrow(
      /FixtureStatefulItem.*field.*empty/i,
    );
  });

  it('rejects a duplicated field code naming the entity and the code', () => {
    const declaration = validDeclaration();
    declaration.fields[1].code = 'CODE';

    expect(() => assertValidAutomationRulesEngineEntityDeclaration(declaration)).toThrow(
      /FixtureStatefulItem.*field code "CODE".*more than once/,
    );
  });

  it('rejects an empty action code naming the entity', () => {
    const declaration = validDeclaration();
    declaration.actions[0].code = '';

    expect(() => assertValidAutomationRulesEngineEntityDeclaration(declaration)).toThrow(
      /FixtureStatefulItem.*action.*empty/i,
    );
  });

  it('rejects a duplicated action code naming the entity and the code', () => {
    const declaration = validDeclaration();
    declaration.actions[1].code = 'RECORD_DESTINATIONS';

    expect(() => assertValidAutomationRulesEngineEntityDeclaration(declaration)).toThrow(
      /FixtureStatefulItem.*action code "RECORD_DESTINATIONS".*more than once/,
    );
  });

  it('rejects a consumer action coded MOVE_TO_STATE, which the engine reserves', () => {
    const declaration = validDeclaration();
    declaration.actions[1].code = 'MOVE_TO_STATE';

    expect(() => assertValidAutomationRulesEngineEntityDeclaration(declaration)).toThrow(
      /FixtureStatefulItem.*"MOVE_TO_STATE".*reserved/,
    );
  });

  it('lets the same code be a field and an action: they are different catalogs', () => {
    const declaration = validDeclaration();
    declaration.actions[0].code = 'CODE';

    expect(() => assertValidAutomationRulesEngineEntityDeclaration(declaration)).not.toThrow();
  });
});

describe('assertValidAutomationRulesEngineOperatorDeclaration', () => {
  const operator = (code: string): AutomationRulesEngineOperatorDeclaration => ({
    code,
    label: 'Starts with',
    requiresValue: true,
    evaluate: () => true,
  });

  it('accepts a declaration with a code', () => {
    expect(() =>
      assertValidAutomationRulesEngineOperatorDeclaration(operator('STARTS_WITH')),
    ).not.toThrow();
  });

  it.each(['', '  '])('rejects an empty operator code (%j)', (code) => {
    expect(() => assertValidAutomationRulesEngineOperatorDeclaration(operator(code))).toThrow(
      /operator.*empty/i,
    );
  });
});
