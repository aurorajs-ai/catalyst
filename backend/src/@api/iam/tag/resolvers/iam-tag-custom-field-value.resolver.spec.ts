/**
 * Unit test for the `IamTag.customFieldValues` field resolver (surgical fix round 3, hallazgo #0).
 *
 * This resolver used to be a hardcoded stub that returned `[]` regardless of `parent` — the
 * root cause of the list/edit columns always coming back blank. The fix makes it forward the
 * eager-loaded relation rows off the parent. These tests would FAIL against the old stub (which
 * ignored `parent`), so they pin the regression: the resolver MUST return exactly what the
 * repository eager-loaded onto `parent.customFieldValues`, and `[]` ONLY when nothing was loaded.
 *
 * The resolver has no constructor dependencies and its `@ResolveField` body is plain, so it is
 * exercised by direct instantiation (no TestingModule / GraphQL context needed).
 */
import type { IamTag, IamTagCustomFieldValue } from '@api/graphql';

import { IamTagCustomFieldValueResolver } from './iam-tag-custom-field-value.resolver';

describe('IamTagCustomFieldValueResolver', () => {
  let resolver: IamTagCustomFieldValueResolver;

  beforeEach(() => {
    resolver = new IamTagCustomFieldValueResolver();
  });

  const buildValueRow = (
    overrides: Partial<IamTagCustomFieldValue>,
  ): IamTagCustomFieldValue =>
    ({
      id: 'value-1',
      rowId: 1,
      tagId: 'tag-1',
      definitionId: 'def-1',
      valueText: 'persisted',
      createdAt: 0,
      updatedAt: 0,
      ...overrides,
    }) as IamTagCustomFieldValue;

  it('returns the REAL eager-loaded value rows off the parent (not the old [] stub)', async () => {
    const rows = [
      buildValueRow({ definitionId: 'def-1', valueText: 'Alice' }),
      buildValueRow({ id: 'value-2', definitionId: 'def-2', valueText: 'Bob' }),
    ];
    const parent = { id: 'tag-1', customFieldValues: rows } as IamTag;

    const result = await resolver.customFieldValues(parent);

    // The exact eager-loaded array — a stub returning `[]` would fail this.
    expect(result).toBe(rows);
    expect(result).toHaveLength(2);
    expect(result[0].valueText).toBe('Alice');
  });

  it('returns [] when the relation was not eager-loaded (undefined on the parent)', async () => {
    const parent = { id: 'tag-1' } as IamTag;

    const result = await resolver.customFieldValues(parent);

    expect(result).toEqual([]);
  });
});
