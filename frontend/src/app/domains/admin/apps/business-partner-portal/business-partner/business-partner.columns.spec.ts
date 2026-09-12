/**
 * T-4.3: the `tenant.name` relation column follows the same missing-relation marker as
 * `supplier-document.columns.ts` (T-17) — '—' only when the relation object itself is missing,
 * never when it resolved but the displayed field is legitimately empty.
 */
import { getBusinessPartnerStandaloneColumns } from './business-partner.columns';

const makeInfo = (value: string | undefined, original: Record<string, unknown>) => ({
  getValue: () => value,
  row: { original },
});

describe('getBusinessPartnerStandaloneColumns — tenant column cell', () => {
  const columns = getBusinessPartnerStandaloneColumns();
  const column = columns.find((c) => c.id === 'tenant.name')!;
  const cellFn = () => column.cell as (info: ReturnType<typeof makeInfo>) => string;

  it('column exists in the column definitions', () => {
    expect(column).toBeDefined();
  });

  it('renders the placeholder when the relation itself is missing', () => {
    expect(cellFn()(makeInfo('irrelevant', { tenant: null }))).toBe('—');
    expect(cellFn()(makeInfo(undefined, {}))).toBe('—');
  });

  it('renders the real value when the relation resolved with a value', () => {
    expect(cellFn()(makeInfo('Acme Corp', { tenant: { id: 't-1' } }))).toBe('Acme Corp');
  });

  it('renders empty (NOT the placeholder) when the relation resolved but the field is empty', () => {
    expect(cellFn()(makeInfo('', { tenant: { id: 't-1' } }))).toBe('');
  });
});
