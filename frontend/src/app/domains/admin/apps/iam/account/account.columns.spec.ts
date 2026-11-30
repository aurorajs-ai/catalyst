import { getAccountStandaloneColumns } from './account.columns';

describe('getAccountStandaloneColumns — typed filters', () => {
  const columns = getAccountStandaloneColumns();
  const filterOf = (id: string) => columns.find((column) => column.id === id)?.filter;

  it('declares the filter type each property type implies', () => {
    expect(filterOf('email')).toEqual({ type: 'text' });
    expect(filterOf('username')).toEqual({ type: 'text' });
    expect(filterOf('code')).toEqual({ type: 'text' });
    expect(filterOf('managedBy')).toEqual({ type: 'text' });
    expect(filterOf('user.name')).toEqual({ type: 'text' });
    expect(filterOf('user.surname')).toEqual({ type: 'text' });
    expect(filterOf('isActive')).toEqual({ type: 'boolean' });
    expect(filterOf('tags')).toEqual({ type: 'textArray' });
    expect(filterOf('scopes')).toEqual({ type: 'textArray' });
    expect(filterOf('type')).toEqual({
      type: 'enum',
      options: ['USER', 'SERVICE'],
      i18nPrefix: 'iam.account.Type',
    });
  });

  it('filters the many-to-many tenants through the display field of the relation', () => {
    expect(filterOf('tenants.name')).toEqual({ type: 'text' });
    expect(columns.some((column) => column.id === 'tenants')).toBe(false);
  });

  it('gives every filterable column a filter', () => {
    const missing = columns.filter((column) => column.filterable && !column.filter);
    expect(missing.map((column) => column.id)).toEqual([]);
  });
});
