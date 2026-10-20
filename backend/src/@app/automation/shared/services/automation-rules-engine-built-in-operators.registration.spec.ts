import {
  AUTOMATION_RULES_ENGINE_REGISTRAR,
  type AutomationRulesEngineOperatorDeclaration,
} from '@bridges/automation/rules-engine/index.js';
import { Test } from '@nestjs/testing';
import { AutomationRulesEngineBuiltInOperatorsRegistration } from './automation-rules-engine-built-in-operators.registration.js';

describe('AutomationRulesEngineBuiltInOperatorsRegistration', () => {
  const registrar = { registerEntity: vi.fn(), registerOperator: vi.fn() };
  let registration: AutomationRulesEngineBuiltInOperatorsRegistration;

  const registered = async (): Promise<
    Record<string, AutomationRulesEngineOperatorDeclaration>
  > => {
    await registration.onApplicationBootstrap();

    return Object.fromEntries(
      registrar.registerOperator.mock.calls.map(([declaration]) => [declaration.code, declaration]),
    );
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    registrar.registerOperator.mockResolvedValue(undefined);

    const moduleRef = await Test.createTestingModule({
      providers: [
        AutomationRulesEngineBuiltInOperatorsRegistration,
        { provide: AUTOMATION_RULES_ENGINE_REGISTRAR, useValue: registrar },
      ],
    }).compile();

    registration = moduleRef.get(AutomationRulesEngineBuiltInOperatorsRegistration);
  });

  it('registers exactly the six built-in operators through the registrar token, once each', async () => {
    const operators = await registered();

    expect(registrar.registerOperator).toHaveBeenCalledTimes(6);
    expect(Object.keys(operators).sort()).toEqual([
      'EQUALS',
      'EXISTS',
      'IN',
      'NOT_EQUALS',
      'NOT_EXISTS',
      'NOT_IN',
    ]);
  });

  it('declares the value kind of each operator: none, a single value or a list', async () => {
    const operators = await registered();

    expect(
      Object.fromEntries(Object.entries(operators).map(([code, o]) => [code, o.valueKind])),
    ).toEqual({
      EXISTS: 'NONE',
      NOT_EXISTS: 'NONE',
      EQUALS: 'SINGLE',
      NOT_EQUALS: 'SINGLE',
      IN: 'LIST',
      NOT_IN: 'LIST',
    });
  });

  it('declares the field value types each operator accepts: BOOLEAN only for EQUALS and NOT_EQUALS', async () => {
    const operators = await registered();
    const nonBoolean = ['TEXT', 'NUMBER', 'OPTIONS', 'REFERENCE'];

    expect(
      Object.fromEntries(Object.entries(operators).map(([code, o]) => [code, o.valueTypes])),
    ).toEqual({
      EXISTS: nonBoolean,
      NOT_EXISTS: nonBoolean,
      EQUALS: [...nonBoolean, 'BOOLEAN'],
      NOT_EQUALS: [...nonBoolean, 'BOOLEAN'],
      IN: nonBoolean,
      NOT_IN: nonBoolean,
    });
  });

  it('binds each code to its own comparison, not a neighbour', async () => {
    const operators = await registered();

    const none = { value: null, values: null };
    const single = (value: string) => ({ value, values: null });
    const list = (...values: string[]) => ({ value: null, values });

    expect(operators.EXISTS.evaluate('x', none)).toBe(true);
    expect(operators.EXISTS.evaluate('', none)).toBe(false);
    expect(operators.NOT_EXISTS.evaluate('', none)).toBe(true);
    expect(operators.NOT_EXISTS.evaluate('x', none)).toBe(false);
    expect(operators.EQUALS.evaluate('A-1', single('A-1'))).toBe(true);
    expect(operators.EQUALS.evaluate('A-1', single('A-2'))).toBe(false);
    expect(operators.NOT_EQUALS.evaluate('A-1', single('A-2'))).toBe(true);
    expect(operators.NOT_EQUALS.evaluate('A-1', single('A-1'))).toBe(false);
    expect(operators.IN.evaluate('A-1', list('A-2', 'A-1'))).toBe(true);
    expect(operators.IN.evaluate('A-1', list('A-2'))).toBe(false);
    expect(operators.NOT_IN.evaluate('A-1', list('A-2'))).toBe(true);
    expect(operators.NOT_IN.evaluate('A-1', list('A-1'))).toBe(false);
  });

  it('gives every operator a label', async () => {
    const operators = await registered();

    for (const operator of Object.values(operators)) {
      expect(operator.label.trim()).not.toBe('');
    }
  });

  it('stops at the first registration that fails, so the failure reaches the boot', async () => {
    registrar.registerOperator.mockRejectedValueOnce(new Error('already registered'));

    await expect(registration.onApplicationBootstrap()).rejects.toThrow('already registered');
    expect(registrar.registerOperator).toHaveBeenCalledTimes(1);
  });
});
