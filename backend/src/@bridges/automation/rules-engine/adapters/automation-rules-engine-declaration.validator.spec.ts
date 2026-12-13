import {
  AUTOMATION_RULES_ENGINE_VALUE_KIND,
  type AutomationRulesEngineEntityDeclaration,
  type AutomationRulesEngineOperatorDeclaration,
  type AutomationRulesEngineValueKind,
  type AutomationRulesEngineValueType,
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
      stateMachines: [{ field: 'stateId', readStateId: () => 's', writeStateId: async () => {} }],
    };

    expect(() => assertValidAutomationRulesEngineEntityDeclaration(bound)).not.toThrow();
  });

  it('accepts two state bindings on different fields', () => {
    const bound = {
      ...validDeclaration(),
      stateMachines: [
        { field: 'stateId', readStateId: () => 's', writeStateId: async () => {} },
        { field: 'reviewStateId', readStateId: () => 's', writeStateId: async () => {} },
      ],
    };

    expect(() => assertValidAutomationRulesEngineEntityDeclaration(bound)).not.toThrow();
  });

  it('rejects two state bindings on the same field naming the entity and the field', () => {
    const duplicated = {
      ...validDeclaration(),
      stateMachines: [
        { field: 'stateId', readStateId: () => 's', writeStateId: async () => {} },
        { field: 'stateId', readStateId: () => 's', writeStateId: async () => {} },
      ],
    };

    expect(() => assertValidAutomationRulesEngineEntityDeclaration(duplicated)).toThrow(
      /FixtureStatefulItem.*stateMachines.*"stateId".*more than once/,
    );
  });

  it.each(['', '  '])('rejects a state binding with the blank field %j', (field) => {
    const blank = {
      ...validDeclaration(),
      stateMachines: [{ field, readStateId: () => 's', writeStateId: async () => {} }],
    };

    expect(() => assertValidAutomationRulesEngineEntityDeclaration(blank)).toThrow(
      /FixtureStatefulItem.*stateMachines.*field/,
    );
  });

  it('rejects an empty stateMachines list: omit it to opt out', () => {
    const empty = { ...validDeclaration(), stateMachines: [] };

    expect(() => assertValidAutomationRulesEngineEntityDeclaration(empty)).toThrow(
      /FixtureStatefulItem.*stateMachines.*omit/,
    );
  });

  it('accepts a line field, with or without options, and a field without isLine', () => {
    const declaration = validDeclaration();
    declaration.fields.push(
      { code: 'LOCATOR', label: 'Locator', valueType: 'TEXT', isLine: true, resolve: () => [] },
      {
        code: 'CHANNEL_LINE',
        label: 'Channel',
        valueType: 'OPTIONS',
        isLine: true,
        options: async () => [],
        resolve: () => [],
      },
    );

    expect(() => assertValidAutomationRulesEngineEntityDeclaration(declaration)).not.toThrow();
  });

  it('still demands a resolver for an OPTIONS line field', () => {
    const declaration = validDeclaration();
    declaration.fields.push({
      code: 'LOCATOR',
      label: 'Locator',
      valueType: 'OPTIONS',
      isLine: true,
      resolve: () => [],
    });

    expect(() => assertValidAutomationRulesEngineEntityDeclaration(declaration)).toThrow(
      /LOCATOR.*options resolver/,
    );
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

  describe('excludes', () => {
    const withExcludes = (excludes: string[], stateMachines = false) => {
      const declaration = validDeclaration();

      declaration.actions[0] = { ...declaration.actions[0], excludes };

      return stateMachines
        ? {
            ...declaration,
            stateMachines: [
              { field: 'stateId', readStateId: () => 's', writeStateId: async () => {} },
            ],
          }
        : declaration;
    };

    it('accepts an exclusion that names another action of the entity', () => {
      expect(() =>
        assertValidAutomationRulesEngineEntityDeclaration(withExcludes(['FAIL'])),
      ).not.toThrow();
    });

    it('rejects an exclusion that names an unknown code, naming entity, action and code', () => {
      expect(() =>
        assertValidAutomationRulesEngineEntityDeclaration(withExcludes(['HODL'])),
      ).toThrow(/FixtureStatefulItem.*"FORWARD".*"HODL"/);
    });

    it('rejects an action that excludes itself, naming entity and action', () => {
      expect(() =>
        assertValidAutomationRulesEngineEntityDeclaration(withExcludes(['FORWARD'])),
      ).toThrow(/FixtureStatefulItem.*"FORWARD"/);
    });

    it('rejects MOVE_TO_STATE when the entity declares no stateMachines', () => {
      expect(() =>
        assertValidAutomationRulesEngineEntityDeclaration(withExcludes(['MOVE_TO_STATE'])),
      ).toThrow(/FixtureStatefulItem.*"FORWARD".*"MOVE_TO_STATE"/);
    });

    it('accepts MOVE_TO_STATE when the entity declares stateMachines', () => {
      expect(() =>
        assertValidAutomationRulesEngineEntityDeclaration(withExcludes(['MOVE_TO_STATE'], true)),
      ).not.toThrow();
    });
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

  it('accepts a BOOLEAN field without a resolver, also as a line field', () => {
    const declaration = validDeclaration();
    declaration.fields.push(
      { code: 'IS_URGENT', label: 'Urgent', valueType: 'BOOLEAN', resolve: () => true },
      {
        code: 'LINE_IS_URGENT',
        label: 'Urgent line',
        valueType: 'BOOLEAN',
        isLine: true,
        resolve: () => [true, false],
      },
    );

    expect(() => assertValidAutomationRulesEngineEntityDeclaration(declaration)).not.toThrow();
  });

  it('rejects a BOOLEAN field that declares a resolver naming the entity and the field', () => {
    const declaration = validDeclaration();
    declaration.fields[1].valueType = 'BOOLEAN';
    declaration.fields[1].options = resolver;

    expect(() => assertValidAutomationRulesEngineEntityDeclaration(declaration)).toThrow(
      /FixtureStatefulItem.*field "CHANNEL".*resolver/i,
    );
  });

  it('accepts an optional MULTILINE_TEXT parameter without a resolver', () => {
    const declaration = validDeclaration();
    declaration.actions[0].parameters = [
      { code: 'body', label: 'Body', type: 'MULTILINE_TEXT', required: false },
    ];

    expect(() => assertValidAutomationRulesEngineEntityDeclaration(declaration)).not.toThrow();
  });

  it('rejects a MULTILINE_TEXT field: it is a parameter type only', () => {
    const declaration = validDeclaration();
    (declaration.fields[1] as { valueType?: unknown }).valueType = 'MULTILINE_TEXT';

    expect(() => assertValidAutomationRulesEngineEntityDeclaration(declaration)).toThrow(
      /FixtureStatefulItem.*field "CHANNEL".*value type/i,
    );
  });

  it('rejects a BOOLEAN parameter naming entity, action and parameter', () => {
    const declaration = validDeclaration();
    declaration.actions[0].parameters = [
      { code: 'flag', label: 'Flag', type: 'BOOLEAN' as never, required: true },
    ];

    expect(() => assertValidAutomationRulesEngineEntityDeclaration(declaration)).toThrow(
      /FixtureStatefulItem.*action "FORWARD".*parameter "flag".*type/i,
    );
  });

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

  it.each(['TEXT', 'MULTILINE_TEXT', 'NUMBER', 'EMAIL_LIST'] as const)(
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
  // No default: an explicit `undefined` must reach the validator as a missing valueKind or valueTypes.
  const operator = (
    code: string,
    valueKind: unknown,
    ...valueTypes: [unknown?]
  ): AutomationRulesEngineOperatorDeclaration => ({
    code,
    label: 'Starts with',
    valueKind: valueKind as AutomationRulesEngineValueKind,
    valueTypes: (valueTypes.length > 0
      ? valueTypes[0]
      : ['TEXT', 'NUMBER']) as AutomationRulesEngineValueType[],
    evaluate: () => true,
  });

  it('accepts a declaration with a code', () => {
    expect(() =>
      assertValidAutomationRulesEngineOperatorDeclaration(
        operator('STARTS_WITH', AUTOMATION_RULES_ENGINE_VALUE_KIND.SINGLE),
      ),
    ).not.toThrow();
  });

  it.each(['', '  '])('rejects an empty operator code (%j)', (code) => {
    expect(() =>
      assertValidAutomationRulesEngineOperatorDeclaration(
        operator(code, AUTOMATION_RULES_ENGINE_VALUE_KIND.SINGLE),
      ),
    ).toThrow(/operator.*empty/i);
  });

  it.each(Object.values(AUTOMATION_RULES_ENGINE_VALUE_KIND))('accepts valueKind %s', (kind) => {
    expect(() =>
      assertValidAutomationRulesEngineOperatorDeclaration(operator('STARTS_WITH', kind)),
    ).not.toThrow();
  });

  it.each([undefined, 'MANY', '', 'single', true])(
    'rejects a missing or unknown valueKind (%j) naming the operator',
    (kind) => {
      expect(() =>
        assertValidAutomationRulesEngineOperatorDeclaration(operator('STARTS_WITH', kind)),
      ).toThrow(/STARTS_WITH.*valueKind/);
    },
  );

  it('accepts every value type, BOOLEAN included', () => {
    expect(() =>
      assertValidAutomationRulesEngineOperatorDeclaration(
        operator('STARTS_WITH', 'SINGLE', ['TEXT', 'NUMBER', 'OPTIONS', 'REFERENCE', 'BOOLEAN']),
      ),
    ).not.toThrow();
  });

  it.each([undefined, null, 'TEXT', {}, [], ['EMAIL_LIST'], ['TEXT', 'DATE'], ['']])(
    'rejects a missing, non-array, empty or unknown valueTypes (%j) naming the operator',
    (valueTypes) => {
      expect(() =>
        assertValidAutomationRulesEngineOperatorDeclaration(
          operator('STARTS_WITH', 'SINGLE', valueTypes),
        ),
      ).toThrow(/STARTS_WITH.*valueTypes/);
    },
  );
});
