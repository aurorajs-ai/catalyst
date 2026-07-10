/**
 * TDD spec for `getEvolutionSelectorColumns` — the column set for the company selector's
 * `au-data-table` (design.md Decision 3, calqued 1:1 from `report-selector.columns.ts`). Unlike the
 * report selector's `company.ticker`/`company.name` (a RELATION column on `GapFinderStudy`), this
 * table's rows ARE `GapFinderCompany` directly — plain `accessorKey`, no relation traversal.
 */
import { getEvolutionSelectorColumns } from './evolution-selector.columns';

/** Minimal CellContext mock — sufficient for these cell functions (they only call `getValue()`). */
const makeInfo = <T>(value: T) => ({ getValue: <V = T>() => value as unknown as V });

describe('getEvolutionSelectorColumns', () => {
  it('declares exactly ticker + name — the two fields an analyst picks a company by', () => {
    const columns = getEvolutionSelectorColumns();
    expect(columns.map((c) => c.id)).toEqual(['ticker', 'name']);
  });

  it('both columns are direct accessors (no relation) — the row IS the company', () => {
    const columns = getEvolutionSelectorColumns();
    expect(columns.every((c) => c.relation === undefined)).toBe(true);
  });

  it('both columns are sortable and searchable', () => {
    const columns = getEvolutionSelectorColumns();
    expect(columns.every((c) => c.sortable && c.searchable)).toBe(true);
  });

  it('renders the raw ticker string (same plain-string cell pattern as the generated columns)', () => {
    const columns = getEvolutionSelectorColumns();
    const tickerColumn = columns.find((c) => c.id === 'ticker')!;
    const cellFn = tickerColumn.cell as (info: ReturnType<typeof makeInfo>) => string;

    expect(cellFn(makeInfo('ACME'))).toBe('ACME');
  });
});
