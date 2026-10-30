/**
 * TDD spec for the three relation-column cells in `supplier-document.columns.ts`
 * (T-17). Asserts `relationCell` shows '—' only when the relation object is
 * missing, never when it resolved but the displayed field is empty.
 */
import { getSupplierDocumentStandaloneColumns } from './supplier-document.columns';

const RELATION_COLUMNS = [
  { id: 'tenant.name', relation: 'tenant' },
  { id: 'businessPartner.tin', relation: 'businessPartner' },
  { id: 'purchaseInvoiceHeader.invoiceNumber', relation: 'purchaseInvoiceHeader' },
] as const;

/** Minimal CellContext mock — only `getValue` and `row.original` are read by `relationCell`. */
const makeInfo = (value: string | undefined, original: Record<string, unknown>) => ({
  getValue: () => value,
  row: { original },
});

describe('getSupplierDocumentStandaloneColumns — relation column cells', () => {
  const columns = getSupplierDocumentStandaloneColumns();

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
