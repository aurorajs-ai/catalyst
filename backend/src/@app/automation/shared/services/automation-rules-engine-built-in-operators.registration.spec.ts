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

  it('registers exactly the four PRD operators through the registrar token, once each', async () => {
    const operators = await registered();

    expect(registrar.registerOperator).toHaveBeenCalledTimes(4);
    expect(Object.keys(operators).sort()).toEqual(['EQUALS', 'EXISTS', 'NOT_EQUALS', 'NOT_EXISTS']);
  });

  it('declares EXISTS and NOT_EXISTS without a value and EQUALS and NOT_EQUALS with one', async () => {
    const operators = await registered();

    expect(
      Object.fromEntries(Object.entries(operators).map(([code, o]) => [code, o.requiresValue])),
    ).toEqual({ EXISTS: false, NOT_EXISTS: false, EQUALS: true, NOT_EQUALS: true });
  });

  it('binds each code to its own comparison, not a neighbour', async () => {
    const operators = await registered();

    expect(operators.EXISTS.evaluate('x', null)).toBe(true);
    expect(operators.EXISTS.evaluate('', null)).toBe(false);
    expect(operators.NOT_EXISTS.evaluate('', null)).toBe(true);
    expect(operators.NOT_EXISTS.evaluate('x', null)).toBe(false);
    expect(operators.EQUALS.evaluate('A-1', 'A-1')).toBe(true);
    expect(operators.EQUALS.evaluate('A-1', 'A-2')).toBe(false);
    expect(operators.NOT_EQUALS.evaluate('A-1', 'A-2')).toBe(true);
    expect(operators.NOT_EQUALS.evaluate('A-1', 'A-1')).toBe(false);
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
