import {
  automationRulesEngineEquals,
  automationRulesEngineExists,
  automationRulesEngineFactText,
  automationRulesEngineNotEquals,
  automationRulesEngineNotExists,
} from './automation-rules-engine-operators.function.js';

describe('automationRulesEngineExists / NotExists', () => {
  it.each([null, undefined, '', []])('treats %j as a fact that does not exist', (fact) => {
    expect(automationRulesEngineExists(fact)).toBe(false);
    expect(automationRulesEngineNotExists(fact)).toBe(true);
  });

  it.each([0, false, '0', ' ', 'A-1', [0], {}, { a: 1 }])(
    'treats %j as a fact that exists',
    (fact) => {
      expect(automationRulesEngineExists(fact)).toBe(true);
      expect(automationRulesEngineNotExists(fact)).toBe(false);
    },
  );
});

describe('automationRulesEngineEquals / NotEquals', () => {
  it('compares the exact text form of a string, a number and a boolean', () => {
    expect(automationRulesEngineEquals('A-1', 'A-1')).toBe(true);
    expect(automationRulesEngineEquals(5, '5')).toBe(true);
    expect(automationRulesEngineEquals(false, 'false')).toBe(true);
    expect(automationRulesEngineEquals('A-1', 'A-2')).toBe(false);
  });

  it('does not trim, fold case or normalise numbers', () => {
    expect(automationRulesEngineEquals(' A-1', 'A-1')).toBe(false);
    expect(automationRulesEngineEquals('a-1', 'A-1')).toBe(false);
    expect(automationRulesEngineEquals(5, '5.0')).toBe(false);
    expect(automationRulesEngineEquals('5.0', '5')).toBe(false);
  });

  it('never equals an object, an array, a missing fact or a missing value', () => {
    expect(automationRulesEngineEquals({}, '[object Object]')).toBe(false);
    expect(automationRulesEngineEquals(['a'], 'a')).toBe(false);
    expect(automationRulesEngineEquals(null, 'null')).toBe(false);
    expect(automationRulesEngineEquals(undefined, 'undefined')).toBe(false);
    expect(automationRulesEngineEquals('x', null)).toBe(false);
  });

  it('NOT_EQUALS is the exact negation of EQUALS, so a missing fact is "not equal"', () => {
    expect(automationRulesEngineNotEquals(null, '5')).toBe(true);
    expect(automationRulesEngineNotEquals(undefined, '5')).toBe(true);
    expect(automationRulesEngineNotEquals({}, '5')).toBe(true);
    expect(automationRulesEngineNotEquals('A-1', 'A-1')).toBe(false);
    expect(automationRulesEngineNotEquals('A-1', 'A-2')).toBe(true);
  });
});

describe('automationRulesEngineFactText', () => {
  it('returns the text form of a string, number or boolean and null otherwise', () => {
    expect(automationRulesEngineFactText('1')).toBe('1');
    expect(automationRulesEngineFactText(1)).toBe('1');
    expect(automationRulesEngineFactText(true)).toBe('true');
    expect(automationRulesEngineFactText('')).toBe('');
    expect(automationRulesEngineFactText(null)).toBeNull();
    expect(automationRulesEngineFactText(undefined)).toBeNull();
    expect(automationRulesEngineFactText({})).toBeNull();
    expect(automationRulesEngineFactText(['1'])).toBeNull();
  });
});
