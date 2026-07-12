import type { QueryStatement } from '../../../query-dsl';
import { buildSearchWhere } from './build-search-where';
import type { CustomFieldSearchColumn } from './custom-field-column';

describe('buildSearchWhere', () => {
  it('returns undefined when value is empty', () => {
    expect(buildSearchWhere('', ['name'])).toBeUndefined();
  });

  it('returns undefined when value is whitespace only', () => {
    expect(buildSearchWhere('   ', ['name'])).toBeUndefined();
  });

  it('returns undefined when columns is empty', () => {
    expect(buildSearchWhere('foo', [])).toBeUndefined();
  });

  it('builds a bare-or iLike clause for a flat column', () => {
    expect(buildSearchWhere('tag', ['name'])).toEqual({
      or: [{ name: { iLike: '%tag%' } }],
    });
  });

  it('combines multiple flat columns under bare or', () => {
    expect(buildSearchWhere('iam', ['name', 'code'])).toEqual({
      or: [{ name: { iLike: '%iam%' } }, { code: { iLike: '%iam%' } }],
    });
  });

  it('nests dotted column ids as relation objects (EXISTS filter), not $...$ keys', () => {
    expect(buildSearchWhere('iam', ['name', 'boundedContext.name'])).toEqual({
      or: [{ name: { iLike: '%iam%' } }, { boundedContext: { name: { iLike: '%iam%' } } }],
    });
  });

  it('nests deep dotted chains recursively', () => {
    expect(buildSearchWhere('ana', ['account.user.name'])).toEqual({
      or: [{ account: { user: { name: { iLike: '%ana%' } } } }],
    });
  });

  it('trims the search value before wrapping in %...%', () => {
    expect(buildSearchWhere('  tag  ', ['name'])).toEqual({
      or: [{ name: { iLike: '%tag%' } }],
    });
  });

  it('emits a where assignable to the DSL statement contract (compile-time anchor)', () => {
    // Fails the type-checked test build if the builder regresses to the
    // Sequelize shape (`[Operator.or]` / `$assoc.col$` keyed records).
    const statement = {
      where: buildSearchWhere('tag', ['name', 'boundedContext.name']),
    } satisfies QueryStatement;
    expect(statement.where).toBeDefined();
  });

  describe('synthetic custom-field columns (design.md D4)', () => {
    it('nests definitionId + valueText under customFieldValues for a text column', () => {
      const textColumn: CustomFieldSearchColumn = {
        kind: 'customField',
        definitionId: 'def-1',
        type: 'text',
      };

      expect(buildSearchWhere('term', [textColumn])).toEqual({
        or: [
          {
            customFieldValues: {
              and: [{ definitionId: { eq: 'def-1' } }, { valueText: { iLike: '%term%' } }],
            },
          },
        ],
      });
    });

    it('combines a plain column and a synthetic text column under the same bare or (regression + extension coexist)', () => {
      const textColumn: CustomFieldSearchColumn = {
        kind: 'customField',
        definitionId: 'def-1',
        type: 'text',
      };

      expect(buildSearchWhere('term', ['name', textColumn])).toEqual({
        or: [
          { name: { iLike: '%term%' } },
          {
            customFieldValues: {
              and: [{ definitionId: { eq: 'def-1' } }, { valueText: { iLike: '%term%' } }],
            },
          },
        ],
      });
    });

    it('resolves a select column term to optionIds client-side and emits valueOptionId in', () => {
      const selectColumn: CustomFieldSearchColumn = {
        kind: 'customField',
        definitionId: 'def-2',
        type: 'select',
        resolveOptionIds: (term) => (term === 'email' ? ['opt-1'] : []),
      };

      expect(buildSearchWhere('email', [selectColumn])).toEqual({
        or: [
          {
            customFieldValues: {
              and: [{ definitionId: { eq: 'def-2' } }, { valueOptionId: { in: ['opt-1'] } }],
            },
          },
        ],
      });
    });

    it('resolves a multiselect column term to optionIds client-side and emits valueOptionIds overlap', () => {
      const multiselectColumn: CustomFieldSearchColumn = {
        kind: 'customField',
        definitionId: 'def-3',
        type: 'multiselect',
        resolveOptionIds: () => ['opt-1', 'opt-2'],
      };

      expect(buildSearchWhere('anything', [multiselectColumn])).toEqual({
        or: [
          {
            customFieldValues: {
              and: [
                { definitionId: { eq: 'def-3' } },
                { valueOptionIds: { overlap: ['opt-1', 'opt-2'] } },
              ],
            },
          },
        ],
      });
    });

    it('never references a value → option relation for select/multiselect general search (F1)', () => {
      const selectColumn: CustomFieldSearchColumn = {
        kind: 'customField',
        definitionId: 'def-2',
        type: 'select',
        resolveOptionIds: () => ['opt-1'],
      };

      const where = buildSearchWhere('email', [selectColumn]);
      const serialized = JSON.stringify(where);

      expect(serialized).not.toContain('"option"');
      expect(serialized).not.toContain('code');
      expect(serialized).toContain('valueOptionId');
    });

    it('omits a select/multiselect column entirely when the client-side resolver finds no match', () => {
      const selectColumn: CustomFieldSearchColumn = {
        kind: 'customField',
        definitionId: 'def-2',
        type: 'select',
        resolveOptionIds: () => [],
      };

      expect(buildSearchWhere('nomatch', [selectColumn])).toBeUndefined();
    });

    it('omits only the unresolved synthetic column while keeping the rest of the or', () => {
      const selectColumn: CustomFieldSearchColumn = {
        kind: 'customField',
        definitionId: 'def-2',
        type: 'select',
        resolveOptionIds: () => [],
      };

      expect(buildSearchWhere('term', ['name', selectColumn])).toEqual({
        or: [{ name: { iLike: '%term%' } }],
      });
    });
  });
});
