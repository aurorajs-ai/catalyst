/**
 * T-4.3: the `tenant.name` and `account.email` relation columns follow the same missing-relation
 * marker as `supplier-document.columns.ts` (T-17) — '—' only when the relation object itself is
 * missing, never when it resolved but the displayed field is legitimately empty.
 */
import { getPartnerContactStandaloneColumns } from './partner-contact.columns';

const RELATION_COLUMNS = [
  { id: 'tenant.name', relation: 'tenant' },
  { id: 'account.email', relation: 'account' },
] as const;

const makeInfo = (value: string | undefined, original: Record<string, unknown>) => ({
  getValue: () => value,
  row: { original },
});

describe('getPartnerContactStandaloneColumns — relation column cells', () => {
  const columns = getPartnerContactStandaloneColumns();

  it.each(RELATION_COLUMNS.map((c) => c.id))('%s column exists in the column definitions', (id) => {
    expect(columns.find((c) => c.id === id)).toBeDefined();
  });

  it.each(RELATION_COLUMNS)(
    'renders the placeholder for %s when the relation itself is missing',
    ({ id, relation }) => {
      const column = columns.find((c) => c.id === id)!;
      const cellFn = column.cell as (info: ReturnType<typeof makeInfo>) => string;

      expect(cellFn(makeInfo('irrelevant', { [relation]: null }))).toBe('—');
      expect(cellFn(makeInfo(undefined, {}))).toBe('—');
    },
  );

  it.each(RELATION_COLUMNS)(
    'renders the real value for %s when the relation resolved with a value',
    ({ id, relation }) => {
      const column = columns.find((c) => c.id === id)!;
      const cellFn = column.cell as (info: ReturnType<typeof makeInfo>) => string;

      expect(cellFn(makeInfo('Acme Corp', { [relation]: { id: 'r-1' } }))).toBe('Acme Corp');
    },
  );

  it.each(RELATION_COLUMNS)(
    'renders empty (NOT the placeholder) for %s when the relation resolved but the field is empty',
    ({ id, relation }) => {
      const column = columns.find((c) => c.id === id)!;
      const cellFn = column.cell as (info: ReturnType<typeof makeInfo>) => string;

      expect(cellFn(makeInfo('', { [relation]: { id: 'r-1' } }))).toBe('');
    },
  );
});
