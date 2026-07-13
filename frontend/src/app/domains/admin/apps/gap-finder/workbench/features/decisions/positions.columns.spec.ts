/**
 * TDD spec for `getPositionsColumns` (judgment-day fix F5). The `ticker` cell renders raw HTML
 * via `[innerHTML]` (catalyst-data-table-management "HTML formatting" pattern); unlike the other
 * cells in this column set, `ticker` is NOT a pre-formatted `Intl.NumberFormat` string — it is a
 * raw string straight off `GapFinderSurveillancePositionRow.company.ticker`. It must be
 * HTML-escaped before interpolation, same convention as `triage.columns.ts`'s local `escapeHtml`.
 */
import { getPositionsColumns } from './positions.columns';

/** Minimal CellContext mock — sufficient for these cell functions (they only call `getValue()`). */
const makeInfo = <T,>(value: T) => ({ getValue: <V = T>() => value as unknown as V });

const labels = () => ({
  ticker: 'Ticker',
  entry: 'Entrada',
  current: 'Actual',
  latentPnl: 'P/L latente',
  killCriteria: 'Criterios',
  noData: 'Sin dato',
});

describe('getPositionsColumns — ticker cell (judgment-day fix F5)', () => {
  it('escapes HTML-significant characters in the ticker before interpolating it into the cell markup', () => {
    const columns = getPositionsColumns({ labels });
    const tickerColumn = columns.find((c) => c.id === 'ticker')!;
    const cellFn = tickerColumn.cell as (info: ReturnType<typeof makeInfo>) => string;

    const rendered = cellFn(makeInfo('<img src=x onerror=alert(1)>'));

    expect(rendered).not.toContain('<img');
    expect(rendered).toContain('&lt;img');
  });

  it('still renders a plain ticker unescaped-looking (round-trips ordinary text untouched)', () => {
    const columns = getPositionsColumns({ labels });
    const tickerColumn = columns.find((c) => c.id === 'ticker')!;
    const cellFn = tickerColumn.cell as (info: ReturnType<typeof makeInfo>) => string;

    expect(cellFn(makeInfo('AAPL'))).toBe('<span class="font-mono font-semibold">AAPL</span>');
  });
});
