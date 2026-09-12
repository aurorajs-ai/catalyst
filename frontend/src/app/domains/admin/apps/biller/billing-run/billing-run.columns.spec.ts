/**
 * T-4.3: the restored `launchedByAccount.email` column follows the same missing-relation marker
 * as `supplier-document.columns.ts` (T-17) — '—' only when the relation object itself is missing,
 * never when it resolved but the displayed field is legitimately empty.
 */
import { getBillingRunStandaloneColumns } from './billing-run.columns';

/** Minimal CellContext mock — only `getValue` and `row.original` are read by the relation cell. */
const makeInfo = (value: string | undefined, original: Record<string, unknown>) => ({
  getValue: () => value,
  row: { original },
});

describe('getBillingRunStandaloneColumns — launchedByAccount column cell', () => {
  const columns = getBillingRunStandaloneColumns();
  const column = columns.find((c) => c.id === 'launchedByAccount.email')!;
  const cellFn = () => column.cell as (info: ReturnType<typeof makeInfo>) => string;

  it('column exists in the column definitions', () => {
    expect(column).toBeDefined();
  });

  it('renders the placeholder when the relation itself is missing', () => {
    expect(cellFn()(makeInfo('irrelevant', { launchedByAccount: null }))).toBe('—');
    expect(cellFn()(makeInfo(undefined, {}))).toBe('—');
  });

  it('renders the real value when the relation resolved with a value', () => {
    expect(cellFn()(makeInfo('jdoe@example.com', { launchedByAccount: { id: 'a-1' } }))).toBe(
      'jdoe@example.com',
    );
  });

  it('renders empty (NOT the placeholder) when the relation resolved but the field is empty', () => {
    expect(cellFn()(makeInfo('', { launchedByAccount: { id: 'a-1' } }))).toBe('');
  });
});
