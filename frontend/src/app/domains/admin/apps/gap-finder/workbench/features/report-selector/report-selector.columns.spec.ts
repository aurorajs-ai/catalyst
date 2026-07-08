/**
 * TDD spec for `getReportSelectorColumns` — the column/query mapping the report-selector table
 * uses to let an analyst pick a study by ticker/company/verdict/studyDate (spec
 * `report-verdict-header`). Load-bearing: `getRelationsNode` must derive `{ company: true }` from
 * these columns, or ticker/company name come back `null` (memory
 * `graphql_fields_vs_sequelize_include`, same gotcha `report.resolver.spec.ts`'s "requests the
 * company relation" test pins on the resolver side).
 *
 * The verdict/studyDate cells are the SAME plain-string renderer the generated `study.columns.ts`
 * and `key-value.columns.ts` use for their own enum/date columns — no label map, no client-side
 * date formatting — so these tests pin "renders the raw value", not a bespoke transform.
 */
import { getRelationsNode } from '@aurora';
import { GapFinderStudyVerdictEnum } from '@src/src/app/aurora.types';
import { getReportSelectorColumns } from './report-selector.columns';

/** Minimal CellContext mock — sufficient for these cell functions (they only call `getValue()`). */
const makeInfo = <T,>(value: T) => ({ getValue: <V = T>() => value as unknown as V });

describe('getReportSelectorColumns', () => {
  it('declares exactly the four columns an analyst picks a report by', () => {
    const columns = getReportSelectorColumns();
    expect(columns.map((c) => c.id)).toEqual(['company.ticker', 'company.name', 'verdict', 'studyDate']);
  });

  it('derives a relations node that eager-loads company (ticker/name would otherwise come back null)', () => {
    const columns = getReportSelectorColumns();
    expect(getRelationsNode(columns)).toMatchObject({ company: true });
  });

  it('all four columns are sortable (the table lets the analyst sort by any of them)', () => {
    const columns = getReportSelectorColumns();
    expect(columns.every((c) => c.sortable)).toBe(true);
  });

  it('renders the raw verdict enum value (same plain-string cell pattern as the generated study/key-value columns — no label map)', () => {
    const columns = getReportSelectorColumns();
    const verdictColumn = columns.find((c) => c.id === 'verdict')!;
    const cellFn = verdictColumn.cell as (info: ReturnType<typeof makeInfo>) => string;

    expect(cellFn(makeInfo(GapFinderStudyVerdictEnum.UNDERVALUED))).toBe(
      GapFinderStudyVerdictEnum.UNDERVALUED,
    );
  });

  it('renders the raw studyDate string (same plain-string cell pattern as the generated columns — no client-side date formatting)', () => {
    const columns = getReportSelectorColumns();
    const dateColumn = columns.find((c) => c.id === 'studyDate')!;
    const cellFn = dateColumn.cell as (info: ReturnType<typeof makeInfo>) => string;

    expect(cellFn(makeInfo('2026-05-12'))).toBe('2026-05-12');
  });
});
