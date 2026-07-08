/**
 * TDD spec for `buildRecentStudiesQueryVariables` — the query-variables mapping the report-selector
 * table's FIRST page pre-loads with (design.md Decision 2, technical check 1): `studyDate desc`, the
 * table's default page size, and the `company` relation (so the selector can show ticker/name
 * without a second round-trip and so the row → `report/:id` link has the data it needs).
 */
import '@angular/compiler';
import { DEFAULT_PAGE_SIZE } from '@aurora';
import { buildRecentStudiesQueryVariables } from './report.resolver';

describe('buildRecentStudiesQueryVariables', () => {
  it('orders by studyDate descending', () => {
    const variables = buildRecentStudiesQueryVariables();

    expect(variables.query?.order).toContainEqual({ field: 'studyDate', dir: 'desc' });
  });

  it('caps the first page at the table default page size (a real paginated table, not an unbounded batch)', () => {
    const variables = buildRecentStudiesQueryVariables();

    expect(variables.query?.limit).toBe(DEFAULT_PAGE_SIZE);
    expect(variables.query?.limit).toBeGreaterThan(0);
  });

  it('starts at offset 0', () => {
    const variables = buildRecentStudiesQueryVariables();

    expect(variables.query?.offset).toBe(0);
  });

  it('requests the company relation (ticker/name would otherwise come back null)', () => {
    const variables = buildRecentStudiesQueryVariables();

    // Pins the fix for the eager-load gotcha (memory `graphql_fields_vs_sequelize_include`): a
    // resolver that forgets `relations` here would silently render blank tickers, not an error.
    expect(variables.query?.relations).toMatchObject({ company: true });
  });
});
