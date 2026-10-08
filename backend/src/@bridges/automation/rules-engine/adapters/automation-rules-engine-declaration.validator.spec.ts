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
      { code: 'CODE', label: 'Code', valueType: 'TEXT', resolve: () => 'A-1' },
      { code: 'CHANNEL', label: 'Channel', valueType: 'TEXT', resolve: () => '1' },
    ],
    actions: [
      { code: 'FORWARD', label: 'Forward', execute: async () => {} },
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
    declaration.actions[1].code = 'FORWARD';

    expect(() => assertValidAutomationRulesEngineEntityDeclaration(declaration)).toThrow(
      /FixtureStatefulItem.*action code "FORWARD".*more than once/,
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

describe('assertValidAutomationRulesEngineEntityDeclaration, typed vocabulary', () => {
  const resolver = async () => [];

  it('accepts OPTIONS and REFERENCE fields with a resolver and typed parameters', () => {
    const declaration = validDeclaration();
    declaration.fields.push(
      {
        code: 'STATE',
        label: 'State',
        valueType: 'OPTIONS',
        options: resolver,
        resolve: () => 's',
      },
      {
        code: 'PARTNER',
        label: 'Partner',
        valueType: 'REFERENCE',
        options: resolver,
        resolve: () => 'p',
      },
    );
    declaration.actions[0].parameters = [
      { code: 'recipients', label: 'Recipients', type: 'EMAIL_LIST', required: true },
      { code: 'days', label: 'Days', type: 'NUMBER', required: true },
      {
        code: 'partnerCode',
        label: 'Partner',
        type: 'REFERENCE',
        required: false,
        options: resolver,
      },
    ];

    expect(() => assertValidAutomationRulesEngineEntityDeclaration(declaration)).not.toThrow();
  });

  it.each([undefined, '', 'DATE', 'EMAIL_LIST'])(
    'rejects a missing or unknown field value type (%j) naming the entity and the field',
    (valueType) => {
      const declaration = validDeclaration();
      (declaration.fields[1] as { valueType?: unknown }).valueType = valueType;

      expect(() => assertValidAutomationRulesEngineEntityDeclaration(declaration)).toThrow(
        /FixtureStatefulItem.*field "CHANNEL".*value type/i,
      );
    },
  );

  it.each(['OPTIONS', 'REFERENCE'] as const)(
    'rejects a %s field without a resolver naming the entity and the field',
    (valueType) => {
      const declaration = validDeclaration();
      declaration.fields[1].valueType = valueType;

      expect(() => assertValidAutomationRulesEngineEntityDeclaration(declaration)).toThrow(
        /FixtureStatefulItem.*field "CHANNEL".*resolver/i,
      );
    },
  );

  it.each(['TEXT', 'NUMBER'] as const)(
    'rejects a %s field that declares a resolver naming the entity and the field',
    (valueType) => {
      const declaration = validDeclaration();
      declaration.fields[1].valueType = valueType;
      declaration.fields[1].options = resolver;

      expect(() => assertValidAutomationRulesEngineEntityDeclaration(declaration)).toThrow(
        /FixtureStatefulItem.*field "CHANNEL".*resolver/i,
      );
    },
  );

  it.each([undefined, '', 'DATE'])(
    'rejects a missing or unknown parameter type (%j) naming entity, action and parameter',
    (type) => {
      const declaration = validDeclaration();
      declaration.actions[0].parameters = [
        { code: 'days', label: 'Days', type: type as never, required: true },
      ];

      expect(() => assertValidAutomationRulesEngineEntityDeclaration(declaration)).toThrow(
        /FixtureStatefulItem.*action "FORWARD".*parameter "days".*type/i,
      );
    },
  );

  it.each(['OPTIONS', 'REFERENCE'] as const)(
    'rejects a %s parameter without a resolver naming entity, action and parameter',
    (type) => {
      const declaration = validDeclaration();
      declaration.actions[0].parameters = [
        { code: 'partnerCode', label: 'Partner', type, required: true },
      ];

      expect(() => assertValidAutomationRulesEngineEntityDeclaration(declaration)).toThrow(
        /FixtureStatefulItem.*action "FORWARD".*parameter "partnerCode".*resolver/i,
      );
    },
  );

  it.each(['TEXT', 'NUMBER', 'EMAIL_LIST'] as const)(
    'rejects a %s parameter that declares a resolver',
    (type) => {
      const declaration = validDeclaration();
      declaration.actions[0].parameters = [
        { code: 'days', label: 'Days', type, required: true, options: resolver },
      ];

      expect(() => assertValidAutomationRulesEngineEntityDeclaration(declaration)).toThrow(
        /FixtureStatefulItem.*action "FORWARD".*parameter "days".*resolver/i,
      );
    },
  );

  it.each(['', '  '])('rejects an empty parameter code (%j) naming entity and action', (code) => {
    const declaration = validDeclaration();
    declaration.actions[0].parameters = [{ code, label: 'Days', type: 'NUMBER', required: true }];

    expect(() => assertValidAutomationRulesEngineEntityDeclaration(declaration)).toThrow(
      /FixtureStatefulItem.*action "FORWARD".*parameter.*empty/i,
    );
  });

  it('rejects a duplicated parameter code naming entity, action and code', () => {
    const declaration = validDeclaration();
    declaration.actions[0].parameters = [
      { code: 'days', label: 'Days', type: 'NUMBER', required: true },
      { code: 'days', label: 'Days again', type: 'NUMBER', required: false },
    ];

    expect(() => assertValidAutomationRulesEngineEntityDeclaration(declaration)).toThrow(
      /FixtureStatefulItem.*action "FORWARD".*parameter "days".*more than once/,
    );
  });

  it('lets two actions declare the same parameter code', () => {
    const declaration = validDeclaration();
    const days = { code: 'days', label: 'Days', type: 'NUMBER', required: true } as const;
    declaration.actions[0].parameters = [days];
    declaration.actions[1].parameters = [days];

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
