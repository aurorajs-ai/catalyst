import type { QueryStatement } from '../../../query-dsl';
import { buildSearchWhere } from './build-search-where';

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
});
