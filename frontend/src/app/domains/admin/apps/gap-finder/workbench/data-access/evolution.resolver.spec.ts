/**
 * TDD spec for the V4 evolution query-variable builders (design.md TC1/TC2/Decision 2, tasks.md
 * 1.1). Each fetcher (`queryPaginate`/`queryFindById`) is a thin wrapper around Apollo, already
 * covered elsewhere — what's load-bearing HERE is the shape of the `QueryStatement` each builder
 * produces: the right `where`, `order`, `limit`, and (for studies/decisions) `relations`, so the
 * eager-load gotcha (memory `graphql_fields_vs_sequelize_include`) does not silently blank out
 * `company`/`study` on the rows.
 */
import '@angular/compiler';
import { DEFAULT_PAGE_SIZE } from '@aurora';
import {
  DECISION_SERIES_LIMIT,
  EVOLUTION_PRICE_LIMIT,
  STUDY_SERIES_LIMIT,
} from './evolution.graphql';
import {
  buildEvolutionCompaniesQueryVariables,
  buildEvolutionDecisionsQueryVariables,
  buildEvolutionPriceQueryVariables,
  buildEvolutionStudiesQueryVariables,
  toChronologicalOrder,
} from './evolution.resolver';

const COMPANY_ID = 'company-42';

describe('buildEvolutionPriceQueryVariables', () => {
  it('filters DIRECTLY by companyId, orders priceDate DESCENDING (newest-first), capped at EVOLUTION_PRICE_LIMIT', () => {
    // desc + limit keeps the MOST RECENT window when a company has more rows than the limit — an
    // asc + limit query would silently keep the OLDEST window instead, dropping all recent data.
    const variables = buildEvolutionPriceQueryVariables(COMPANY_ID);

    expect(variables.query?.where).toMatchObject({ companyId: { eq: COMPANY_ID } });
    expect(variables.query?.order).toContainEqual({ field: 'priceDate', dir: 'desc' });
    expect(variables.query?.limit).toBe(EVOLUTION_PRICE_LIMIT);
  });

  it('requests no relation — historical-price rows carry no relation the chart needs', () => {
    const variables = buildEvolutionPriceQueryVariables(COMPANY_ID);
    expect(variables.query?.relations).toBeUndefined();
  });
});

describe('buildEvolutionStudiesQueryVariables', () => {
  it('filters by companyId, orders studyDate DESCENDING (newest-first), capped at STUDY_SERIES_LIMIT', () => {
    // Same newest-window rationale as the price query — reversed back to ascending client-side via
    // `toChronologicalOrder` before reaching the chart/comparator.
    const variables = buildEvolutionStudiesQueryVariables(COMPANY_ID);

    expect(variables.query?.where).toMatchObject({ companyId: { eq: COMPANY_ID } });
    expect(variables.query?.order).toContainEqual({ field: 'studyDate', dir: 'desc' });
    expect(variables.query?.limit).toBe(STUDY_SERIES_LIMIT);
  });
});

describe('toChronologicalOrder', () => {
  it('reverses a newest-first (desc) page back to ascending chronological order', () => {
    const rowsNewestFirst = [{ date: '2024-03-01' }, { date: '2024-02-01' }, { date: '2024-01-01' }];

    expect(toChronologicalOrder(rowsNewestFirst)).toEqual([
      { date: '2024-01-01' },
      { date: '2024-02-01' },
      { date: '2024-03-01' },
    ]);
  });

  it('keeps the newest window when the source has more rows than the query limit', () => {
    // Simulates the real bug: a company with 5 rows of history but a limit of 3. With `order: desc,
    // limit: 3` the backend returns the 3 MOST RECENT rows, newest-first. If the resolver instead
    // queried `asc + limit 3`, the backend would return the 3 OLDEST rows instead — this test pins
    // that the KEPT window is the newest one, and that it comes out ascending after the reverse.
    const allRowsAscending = Array.from({ length: 5 }, (_, i) => ({ date: `2024-0${i + 1}-01` }));
    const limit = 3;
    const backendPageNewestFirst = [...allRowsAscending].slice(-limit).reverse();

    const result = toChronologicalOrder(backendPageNewestFirst);

    expect(result).toEqual(allRowsAscending.slice(-limit));
    expect(result[0].date).toBe('2024-03-01'); // newest window's oldest entry, NOT '2024-01-01'
    expect(result[result.length - 1].date).toBe('2024-05-01'); // most recent entry, ascending order
  });

  it('does not mutate the input array', () => {
    const input = [{ date: 'b' }, { date: 'a' }];
    const copy = [...input];

    toChronologicalOrder(input);

    expect(input).toEqual(copy);
  });
});

describe('buildEvolutionDecisionsQueryVariables', () => {
  it('filters DIRECTLY by the denormalized companyId (design.md TC2), not a relation-nested where through study', () => {
    const variables = buildEvolutionDecisionsQueryVariables(COMPANY_ID);

    // A relation-nested filter would look like `{ study: { companyId: { eq } } }` — pinning the
    // flat shape here fails if someone "corrects" this back to the nested form later.
    expect(variables.query?.where).toEqual({ companyId: { eq: COMPANY_ID } });
    expect(variables.query?.limit).toBe(DECISION_SERIES_LIMIT);
  });

  it('requests the study relation so study.studyDate is available to anchor each decision marker', () => {
    const variables = buildEvolutionDecisionsQueryVariables(COMPANY_ID);
    expect(variables.query?.relations).toMatchObject({ study: true });
  });
});

describe('buildEvolutionCompaniesQueryVariables', () => {
  it('orders by ticker ascending, starts at offset 0, caps at the table default page size', () => {
    const variables = buildEvolutionCompaniesQueryVariables();

    expect(variables.query?.order).toContainEqual({ field: 'ticker', dir: 'asc' });
    expect(variables.query?.offset).toBe(0);
    expect(variables.query?.limit).toBe(DEFAULT_PAGE_SIZE);
  });
});
