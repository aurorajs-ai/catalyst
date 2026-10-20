import {
  automationRulesEngineEquals,
  automationRulesEngineExists,
  automationRulesEngineFactText,
  automationRulesEngineIn,
  automationRulesEngineNotEquals,
  automationRulesEngineNotExists,
  automationRulesEngineNotIn,
} from './automation-rules-engine-operators.function.js';

const single = (value: string | null) => ({ value, values: null });
const list = (values: string[] | null) => ({ value: null, values });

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
    expect(automationRulesEngineEquals('A-1', single('A-1'))).toBe(true);
    expect(automationRulesEngineEquals(5, single('5'))).toBe(true);
    expect(automationRulesEngineEquals(false, single('false'))).toBe(true);
    expect(automationRulesEngineEquals('A-1', single('A-2'))).toBe(false);
  });

  it('does not trim, fold case or normalise numbers', () => {
    expect(automationRulesEngineEquals(' A-1', single('A-1'))).toBe(false);
    expect(automationRulesEngineEquals('a-1', single('A-1'))).toBe(false);
    expect(automationRulesEngineEquals(5, single('5.0'))).toBe(false);
    expect(automationRulesEngineEquals('5.0', single('5'))).toBe(false);
  });

  it('never equals an object, an array, a missing fact or a missing value', () => {
    expect(automationRulesEngineEquals({}, single('[object Object]'))).toBe(false);
    expect(automationRulesEngineEquals(['a'], single('a'))).toBe(false);
    expect(automationRulesEngineEquals(null, single('null'))).toBe(false);
    expect(automationRulesEngineEquals(undefined, single('undefined'))).toBe(false);
    expect(automationRulesEngineEquals('x', single(null))).toBe(false);
  });

  it('NOT_EQUALS is the exact negation of EQUALS, so a missing fact is "not equal"', () => {
    expect(automationRulesEngineNotEquals(null, single('5'))).toBe(true);
    expect(automationRulesEngineNotEquals(undefined, single('5'))).toBe(true);
    expect(automationRulesEngineNotEquals({}, single('5'))).toBe(true);
    expect(automationRulesEngineNotEquals('A-1', single('A-1'))).toBe(false);
    expect(automationRulesEngineNotEquals('A-1', single('A-2'))).toBe(true);
  });
});

describe('automationRulesEngineEquals / NotEquals on a BOOLEAN field', () => {
  it.each([
    [true, 'true', true],
    [true, 'false', false],
    [false, 'false', true],
    [false, 'true', false],
  ])('fact %j against %j: EQUALS is %j and NOT_EQUALS is its negation', (fact, value, equals) => {
    expect(automationRulesEngineEquals(fact, single(value))).toBe(equals);
    expect(automationRulesEngineNotEquals(fact, single(value))).toBe(!equals);
  });

  it.each(['true', 'false'])(
    'a null fact equals neither (%j) and is "not equal" to both',
    (value) => {
      expect(automationRulesEngineEquals(null, single(value))).toBe(false);
      expect(automationRulesEngineNotEquals(null, single(value))).toBe(true);
    },
  );
});

describe('automationRulesEngineIn / NotIn', () => {
  it.each([
    ['a text fact that is in the list', 'A-1', ['A-1', 'A-2'], true],
    ['a text fact that is not in the list', 'A-3', ['A-1', 'A-2'], false],
    ['a number fact by its text form', 5, ['4', '5'], true],
    ['a number fact that differs by formatting', 5, ['5.0'], false],
    ['a boolean fact by its text form', false, ['true', 'false'], true],
    ['a fact that differs only by case', 'a-1', ['A-1'], false],
    ['a fact that differs only by surrounding spaces', ' A-1', ['A-1'], false],
    ['an empty-string fact against a list holding the empty string', '', [''], true],
    ['an array fact', ['A-1'], ['A-1'], false],
    ['an object fact', {}, ['[object Object]'], false],
    ['a null fact', null, ['null', ''], false],
    ['an undefined fact', undefined, ['undefined'], false],
  ])('IN holds for %s: %s', (_label, fact, values, expected) => {
    expect(automationRulesEngineIn(fact, list(values))).toBe(expected);
    expect(automationRulesEngineNotIn(fact, list(values))).toBe(!expected);
  });

  it('never contains anything when the list is null, so NOT_IN holds', () => {
    expect(automationRulesEngineIn('A-1', list(null))).toBe(false);
    expect(automationRulesEngineNotIn('A-1', list(null))).toBe(true);
    expect(automationRulesEngineNotIn(null, list(null))).toBe(true);
  });

  it('never contains anything when the list is empty', () => {
    expect(automationRulesEngineIn('A-1', list([]))).toBe(false);
    expect(automationRulesEngineNotIn('A-1', list([]))).toBe(true);
  });

  it('reads the list, not the single value', () => {
    expect(automationRulesEngineIn('A-1', { value: 'A-1', values: ['A-2'] })).toBe(false);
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
