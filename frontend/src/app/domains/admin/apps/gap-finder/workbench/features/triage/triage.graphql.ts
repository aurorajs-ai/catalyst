/**
 * Data-access wiring for the triage inbox (design.md D3 "Opción A, frontend-assembly"; tasks.md
 * 3.4). THREE batched, generated `queryPaginate` calls — never a per-idea fetch:
 *
 *   1. `INVESTMENT_IDEA_LIST_CONFIG` — the pending/active inbox page.
 *   2. `COMPANY_LIST_CONFIG` — `ticker IN (<distinct tickers of the page>)`.
 *   3. `STUDY_LIST_CONFIG` — `companyId IN (<resolved company ids>)`, newest-first.
 *
 * The join (idea -> company -> latest study) is done by the pure `triage.derive.ts`, kept
 * separate from this I/O-owning module (catalyst-data-layer: fetchers stay pure calls, no
 * signals). Reused configs come from each module's public barrel (HR-BARRELS-001) — never a
 * deep-path into `data-access/*`.
 */
import { inject, Injector, runInInjectionContext } from '@angular/core';
import {
  buildSortOrder,
  ORDER_DIRECTION,
  queryPaginate,
  type DataTableData,
  type OrderClause,
  type QueryStatement,
} from '@aurora';
import {
  type GapFinderCompany,
  type GapFinderInvestmentIdea,
  type GapFinderStudy,
} from '@src/src/app/aurora.types';
import { map, of, switchMap, type Observable } from 'rxjs';
import { COMPANY_LIST_CONFIG } from '../../../company';
import { INVESTMENT_IDEA_LIST_CONFIG } from '../../../investment-idea';
import { STUDY_LIST_CONFIG } from '../../../study';
import {
  deriveTriagePrescreen,
  indexCompaniesByTicker,
  selectLatestStudyPerCompany,
  type TriageCompanyInfo,
  type TriageRow,
  type TriageStudySlice,
} from './triage.derive';

/** The inbox's base filter (design.md D3/D6): pending AND active. Passed as the
 * `usePaginatedDataTable` `constraint` (ANDed with the user's search/filter `where`) so a search
 * term can never surface a studied or soft-deleted idea. */
export const TRIAGE_BASE_WHERE: NonNullable<QueryStatement['where']> = {
  isStudied: { eq: false },
  deletedAt: { isNull: true },
};

/**
 * `buildSortOrder([])`'s untouched fallback is `[{ field: 'rowId', dir: 'desc' }]` — this view has
 * no sortable `rowId`/"Prioridad" column (design.md D6 explicitly omits one), so an analyst can
 * never PRODUCE this exact shape by clicking a column header; it can only be the unsorted default.
 * Swapped for the documented default order, `capturedAt DESC` (signal freshness) — the shared
 * `usePaginatedDataTable` preset does not expose a way to override its internal fallback column.
 */
export function resolveTriageOrder(order: readonly OrderClause[] | undefined): OrderClause[] {
  const isUntouchedDefault = !order || (order.length === 1 && order[0].field === 'rowId');
  return isUntouchedDefault ? [{ field: 'capturedAt', dir: ORDER_DIRECTION.DESC }] : [...order];
}

function distinctTickers(ideas: readonly GapFinderInvestmentIdea[]): string[] {
  return [...new Set(ideas.map((idea) => idea.ticker))];
}

interface JoinInput {
  readonly ideasPage: DataTableData<GapFinderInvestmentIdea>;
  readonly companies: readonly TriageCompanyInfo[];
  readonly studies: readonly TriageStudySlice[];
}

/** GraphQL optionals are `Maybe<T> | undefined`; the pure derive works over honest `T | null`
 * slices — normalize at this I/O boundary (`?? null`), never inside the derive. */
function toCompanyInfo(company: GapFinderCompany): TriageCompanyInfo {
  return {
    id: company.id,
    ticker: company.ticker,
    name: company.name ?? null,
    reportingCurrency: company.reportingCurrency ?? null,
  };
}

function toStudySlice(study: GapFinderStudy): TriageStudySlice {
  return {
    companyId: study.companyId,
    studyDate: study.studyDate,
    peTtm: study.peTtm ?? null,
    fcfYield: study.fcfYield ?? null,
    netDebtEbitda: study.netDebtEbitda ?? null,
    peerMedianNetDebtEbitda: study.peerMedianNetDebtEbitda ?? null,
  };
}

function fetchCompaniesForTickers(tickers: readonly string[]): Observable<TriageCompanyInfo[]> {
  if (tickers.length === 0) return of([]);
  return queryPaginate<GapFinderCompany>(
    COMPANY_LIST_CONFIG.queryPagination,
    COMPANY_LIST_CONFIG.paginationKey,
    COMPANY_LIST_CONFIG.fields,
    { query: { where: { ticker: { in: [...tickers] } }, limit: tickers.length } },
  ).pipe(map((page) => page.rows.map(toCompanyInfo)));
}

function fetchLatestStudiesForCompanies(
  companyIds: readonly string[],
): Observable<TriageStudySlice[]> {
  if (companyIds.length === 0) return of([]);
  return queryPaginate<GapFinderStudy>(
    STUDY_LIST_CONFIG.queryPagination,
    STUDY_LIST_CONFIG.paginationKey,
    STUDY_LIST_CONFIG.fields,
    {
      query: {
        where: { companyId: { in: [...companyIds] } },
        order: buildSortOrder([{ id: 'studyDate', desc: true }]),
        // Generous cap: several studies accrue per company over time; `selectLatestStudyPerCompany`
        // keeps only the newest per companyId regardless, this just bounds the page size.
        limit: Math.max(companyIds.length * 20, 100),
      },
    },
  ).pipe(map((page) => page.rows.map(toStudySlice)));
}

/**
 * The composed `paginate` function fed into `usePaginatedDataTable<TriageRow>` (triage.page.ts).
 * Overrides the unsorted default order (see `resolveTriageOrder`), fetches the ideas page, then
 * batches companies (by ticker) and studies (by companyId) for that page's rows, and joins them
 * via the pure `deriveTriagePrescreen`.
 */
export function paginateTriageRows(input: {
  query: QueryStatement;
  constraint?: QueryStatement;
}): Observable<DataTableData<TriageRow>> {
  const { queryPagination, paginationKey, fields } = INVESTMENT_IDEA_LIST_CONFIG;
  // The 2nd/3rd fetches fire inside `switchMap` callbacks — ASYNCHRONOUSLY, after the caller's
  // injection context is gone. `queryPaginate` does `inject(Apollo)` at call time, so those inner
  // calls must be re-wrapped (NG0203 otherwise) — same pattern as `launch.page`'s `runFetcher`.
  const injector = inject(Injector);
  const inContext = <T>(fn: () => Observable<T>): Observable<T> =>
    runInInjectionContext(injector, fn);

  return queryPaginate<GapFinderInvestmentIdea>(queryPagination, paginationKey, fields, {
    query: { ...input.query, order: resolveTriageOrder(input.query.order) },
    constraint: input.constraint,
  }).pipe(
    switchMap((ideasPage) =>
      inContext(() => fetchCompaniesForTickers(distinctTickers(ideasPage.rows))).pipe(
        switchMap((companies) =>
          inContext(() =>
            fetchLatestStudiesForCompanies(companies.map((company) => company.id)),
          ).pipe(map((studies): JoinInput => ({ ideasPage, companies, studies }))),
        ),
      ),
    ),
    map(({ ideasPage, companies, studies }) => {
      const rows = deriveTriagePrescreen(
        ideasPage.rows,
        indexCompaniesByTicker(companies),
        selectLatestStudyPerCompany(studies),
      );
      return { total: ideasPage.total, count: ideasPage.count, rows };
    }),
  );
}
