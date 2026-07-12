/**
 * Workbench-local query for the V4 evolution price series (design.md TC1): the `historical-price`
 * module has NO frontend data-access (no `HISTORICAL_PRICE_LIST_CONFIG`, no generated CRUD) — only
 * the backend query `gapFinderPaginateHistoricalPrices` exists. Generating the frontend module
 * would add a 2-screen CRUD + a possible menu entry, which is out of Solution mode for this change
 * (design.md "Alternativas descartadas"). This file authors the NARROW query by hand instead,
 * mirroring the shape every OTHER generated `*.graphql.ts` uses for its pagination query.
 *
 * Field-selection gotcha (verified against the real backend schema, not assumed): the shared
 * `Pagination` type (`@aurora/modules/graphql/core.graphql`) declares `rows: [JSON]!` — a scalar
 * list, not a concrete `[GapFinderHistoricalPrice]`. Every generated pagination query in this
 * codebase (`company.graphql.ts`, `study.graphql.ts`, `decision.graphql.ts`, ...) therefore writes
 * `rows` BARE, with no field sub-selection — selecting sub-fields on a JSON scalar is a GraphQL
 * validation error. This query follows the SAME shape (design.md's informal
 * `rows { id priceDate close }` pseudocode does not match the real schema — confirmed by reading
 * `backend/src/@api/gap-finder/historical-price/graphql/gap-finder-historical-price.graphql`).
 *
 * `PRICE_FIELDS` is still exported and passed to `queryPaginate` for API symmetry with every other
 * resolver in this codebase (e.g. `STUDY_LIST_CONFIG.fields` in `report.resolver.ts`) — `fields` is
 * only actually spliced into a query that carries a `#FIELDS` marker (`parseGqlFields`), which
 * `paginationQuery` does not, so this constant is inert for THIS query but keeps the call site
 * shape identical to every other `queryPaginate<T>(query, key, fields, variables)` call.
 */
import gql from 'graphql-tag';

/** Fields present on each `GapFinderHistoricalPrice` row returned inside the JSON `rows` array. */
export const PRICE_FIELDS = `
  id
  priceDate
  close
`;

export const paginateHistoricalPricesQuery = gql`
  query GapFinderPaginateHistoricalPrices(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    pagination: gapFinderPaginateHistoricalPrices(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

/**
 * ~10 years x ~252 trading days/year, comfortably below the DSL's `DEFAULT_MAX_LIMIT` (10000) —
 * design.md TC1: a single `queryPaginate` call brings back the full window the chart needs (no
 * scroll-pagination; the chart plots the entire series at once). If a company's history EXCEEDS this
 * limit, `buildEvolutionPriceQueryVariables` orders `priceDate desc` so the kept window is the most
 * RECENT one, not the oldest — the resolver reverses it back to ascending via `toChronologicalOrder`
 * before the chart consumes it.
 */
export const EVOLUTION_PRICE_LIMIT = 2700;

/**
 * Generous batch for a company's studies — feeds BOTH the chart markpoints and the comparator's two
 * `hlm-select`s (design.md TC4, "ese MISMO array alimenta..."). A company accruing more studies than
 * this in Phase 1 is not expected; raise if that assumption breaks. Same newest-window-first
 * treatment as `EVOLUTION_PRICE_LIMIT` if the cap is ever hit.
 */
export const STUDY_SERIES_LIMIT = 500;

/** Same rationale as `STUDY_SERIES_LIMIT`, for a company's decisions. */
export const DECISION_SERIES_LIMIT = 500;
