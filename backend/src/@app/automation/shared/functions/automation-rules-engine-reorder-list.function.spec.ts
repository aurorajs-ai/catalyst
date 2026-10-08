import { BadRequestException } from '@nestjs/common';
import { automationRulesEngineAssertReorderList } from './automation-rules-engine-reorder-list.function.js';

/**
 * A reorder lists exactly the current set, because the renumbering needs every element
 * (specs/rules-engine-decision-tables: "Definitions and rows are reordered atomically").
 */
describe('automationRulesEngineAssertReorderList', () => {
  const current = ['a', 'b', 'c'];

  const rejection = (given: string[]) => () =>
    automationRulesEngineAssertReorderList(current, given, { scope: 'entity-1' });

  it('accepts the current set in any order', () => {
    expect(rejection(['c', 'a', 'b'])).not.toThrow();
    expect(rejection(['a', 'b', 'c'])).not.toThrow();
  });

  it('rejects a list that misses an element, with a translated 400', () => {
    expect(rejection(['a', 'b'])).toThrow(BadRequestException);
    expect(rejection(['a', 'b'])).toThrow(
      expect.objectContaining({
        response: expect.objectContaining({
          translation: 'automation.error.rulesEngineReorderListInvalid',
        }),
      }),
    );
  });

  it('rejects a repeated element even when the length matches', () => {
    expect(rejection(['a', 'b', 'b'])).toThrow(BadRequestException);
  });

  it('rejects an element that does not belong to the set', () => {
    expect(rejection(['a', 'b', 'foreign'])).toThrow(BadRequestException);
    expect(rejection(['a', 'b', 'c', 'foreign'])).toThrow(BadRequestException);
  });

  it('rejects an empty list for a non-empty set, and accepts it for an empty one', () => {
    expect(rejection([])).toThrow(BadRequestException);
    expect(() =>
      automationRulesEngineAssertReorderList([], [], { scope: 'entity-1' }),
    ).not.toThrow();
  });

  it('names the scope in the error params', () => {
    expect(rejection(['a'])).toThrow(
      expect.objectContaining({
        response: expect.objectContaining({ params: { scope: 'entity-1' } }),
      }),
    );
  });
});
