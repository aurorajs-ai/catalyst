import type {
  AutomationRulesEngineEntityDeclaration,
  AutomationRulesEngineOperatorDeclaration,
} from '@bridges/automation/rules-engine/index.js';
import { AutomationRulesEngineRegistryService } from './automation-rules-engine-registry.service.js';

const entity = (entityType = 'FixtureStatefulItem'): AutomationRulesEngineEntityDeclaration => ({
  entityType,
  label: 'Item',
  fields: [{ code: 'CODE', label: 'Code', valueType: 'TEXT', resolve: () => 'A-1' }],
  actions: [{ code: 'NOTIFY', label: 'Notify', execute: async () => {} }],
});

const operator = (code = 'STARTS_WITH'): AutomationRulesEngineOperatorDeclaration => ({
  code,
  label: 'Starts with',
  valueKind: 'SINGLE',
  valueTypes: ['TEXT'],
  evaluate: (fact, { value }) => (fact as string).startsWith(value as string),
});

describe('AutomationRulesEngineRegistryService', () => {
  let registry: AutomationRulesEngineRegistryService;

  beforeEach(() => {
    registry = new AutomationRulesEngineRegistryService();
  });

  it('stores an entity declaration by entityType and returns the very same declaration', () => {
    const declaration = entity();

    registry.registerEntity(declaration);

    expect(registry.findEntity('FixtureStatefulItem')).toBe(declaration);
  });

  it('stores an operator by code and returns the very same declaration', () => {
    const declaration = operator();

    registry.registerOperator(declaration);

    expect(registry.findOperator('STARTS_WITH')).toBe(declaration);
  });

  it('returns undefined for an unknown entityType or operator code', () => {
    registry.registerEntity(entity());
    registry.registerOperator(operator());

    expect(registry.findEntity('Other')).toBeUndefined();
    expect(registry.findOperator('OTHER')).toBeUndefined();
  });

  it('keeps entities and operators independent: the same string is a different key in each', () => {
    registry.registerEntity(entity('SHARED'));

    expect(() => registry.registerOperator(operator('SHARED'))).not.toThrow();
  });

  it('rejects a second registration of the same entityType naming it, keeping the first', () => {
    const first = entity();
    registry.registerEntity(first);

    expect(() => registry.registerEntity(entity())).toThrow(/FixtureStatefulItem/);
    expect(registry.findEntity('FixtureStatefulItem')).toBe(first);
  });

  it('rejects a second registration of the same operator code naming it, keeping the first', () => {
    const first = operator();
    registry.registerOperator(first);

    expect(() => registry.registerOperator(operator())).toThrow(/STARTS_WITH/);
    expect(registry.findOperator('STARTS_WITH')).toBe(first);
  });

  it('assertEntityNotRegistered and assertOperatorNotRegistered throw only after registration', () => {
    expect(() => registry.assertEntityNotRegistered('FixtureStatefulItem')).not.toThrow();
    expect(() => registry.assertOperatorNotRegistered('STARTS_WITH')).not.toThrow();

    registry.registerEntity(entity());
    registry.registerOperator(operator());

    expect(() => registry.assertEntityNotRegistered('FixtureStatefulItem')).toThrow(
      /FixtureStatefulItem/,
    );
    expect(() => registry.assertOperatorNotRegistered('STARTS_WITH')).toThrow(/STARTS_WITH/);
  });
});
