import { relationCell } from './relation-cell';

interface Row {
  tenant: { id: string } | null | undefined;
}

/** Minimal CellContext mock — only `getValue` and `row.original` are read by `relationCell`. */
const makeInfo = (value: string | undefined, original: Partial<Row>) => ({
  getValue: () => value,
  row: { original },
});

function cellFn(relation: keyof Row): (info: ReturnType<typeof makeInfo>) => string {
  return relationCell<Row, keyof Row>(relation) as (info: ReturnType<typeof makeInfo>) => string;
}

describe('relationCell', () => {
  it('renders the placeholder when the relation object is null', () => {
    expect(cellFn('tenant')(makeInfo('irrelevant', { tenant: null }))).toBe('—');
  });

  it('renders the placeholder when the relation object is undefined', () => {
    expect(cellFn('tenant')(makeInfo(undefined, {}))).toBe('—');
  });

  it('renders the real value when the relation resolved with a value', () => {
    expect(cellFn('tenant')(makeInfo('Acme Corp', { tenant: { id: 't-1' } }))).toBe('Acme Corp');
  });

  it('renders empty (NOT the placeholder) when the relation resolved but the field is empty', () => {
    expect(cellFn('tenant')(makeInfo('', { tenant: { id: 't-1' } }))).toBe('');
  });
});
