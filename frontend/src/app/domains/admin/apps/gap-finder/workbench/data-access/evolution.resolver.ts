/**
 * Fetchers for the V4 evolution route (design.md Decision 2, "Acceso por capa"). FETCHERS
 * (`queryPaginate`/`queryFindById`), never composables — resolvers have no lifecycle for signals
 * (catalyst-data-layer skill). Reuses the GENERATED `COMPANY_LIST_CONFIG`/`COMPANY_DETAIL_CONFIG`/
 * `STUDY_LIST_CONFIG`/`DECISION_LIST_CONFIG` via each module's public barrel (HR-CODEGEN-001) plus
 * the workbench-LOCAL `paginateHistoricalPricesQuery` (design.md TC1 — `historical-price` has no
 * frontend data-access to reuse).
 *
 * Relation gotchas (memory `graphql_fields_vs_sequelize_include`): a sub-selection alone does NOT
 * eager-load a relation — the query's `relations` node must name it explicitly, or the row comes
 * back with that relation `null`.
 *  - Studies: `relations: { company: true }`, reusing `STUDY_RELATIONS` the SAME way
 *    `report.resolver.ts` does, from the study module's own standalone columns — one derivation,
 *    not two hand-rolled copies that could drift apart.
 *  - Decisions: `relations: { study: true }` (design.md TC2) so `study.studyDate` is populated to
 *    anchor each decision marker (BR-GAPFINDER-001). `decision.companyId` is a DENORMALIZED FK
 *    (`decision.aurora.yaml`: "permite listar el historial de decisiones de una empresa sin pasar
 *    por study") — the filter is a DIRECT `companyId` predicate, never `{ study: { companyId } }`.
 */
import { type ResolveFn } from '@angular/router';
import {
  buildSortOrder,
  DEFAULT_PAGE_SIZE,
  getRelationsNode,
  queryFindById,
  queryPaginate,
  type DataTableData,
  type FetchVariables,
} from '@aurora';
import {
  type GapFinderCompany,
  type GapFinderDecision,
  type GapFinderHistoricalPrice,
  type GapFinderStudy,
} from '@src/src/app/aurora.types';
import { forkJoin, map, of, type Observable } from 'rxjs';
import { COMPANY_DETAIL_CONFIG, COMPANY_LIST_CONFIG } from '../../company';
import { DECISION_LIST_CONFIG } from '../../decision';
import { getStudyStandaloneColumns, STUDY_LIST_CONFIG } from '../../study';
import {
  DECISION_SERIES_LIMIT,
  EVOLUTION_PRICE_LIMIT,
  paginateHistoricalPricesQuery,
  PRICE_FIELDS,
  STUDY_SERIES_LIMIT,
} from './evolution.graphql';

/** Reuses the study module's own relation declaration (`company.ticker` column) — one derivation,
 * shared with `report.resolver.ts`'s `STUDY_RELATIONS`, instead of a second hand-rolled copy. */
const STUDY_RELATIONS = getRelationsNode(getStudyStandaloneColumns());

export interface EvolutionResolvedData {
  readonly company: GapFinderCompany | null;
  readonly prices: GapFinderHistoricalPrice[];
  readonly studies: GapFinderStudy[];
  readonly decisions: GapFinderDecision[];
}

// ─── Query-variable builders (pure — TDD, tasks.md 1.1) ────────────────────────

/**
 * Orders `priceDate` DESCENDING (newest-first), capped at `EVOLUTION_PRICE_LIMIT`. A company with
 * more rows than the limit MUST keep its most RECENT window — `order: asc, limit: N` would instead
 * keep the OLDEST `N` rows, silently truncating away every recent price. Callers reverse the fetched
 * page back to ascending with `toChronologicalOrder` before charting (the chart expects ascending).
 */
export function buildEvolutionPriceQueryVariables(companyId: string): FetchVariables {
  return {
    query: {
      where: { companyId: { eq: companyId } },
      order: buildSortOrder([{ id: 'priceDate', desc: true }]),
      limit: EVOLUTION_PRICE_LIMIT,
    },
  };
}

/**
 * Same newest-window rationale as `buildEvolutionPriceQueryVariables`: orders `studyDate`
 * DESCENDING, capped at `STUDY_SERIES_LIMIT`. Callers reverse the page back to ascending with
 * `toChronologicalOrder` — the comparator's "two most recent" default (`twoMostRecentStudies`)
 * re-sorts by `studyDate` itself and does not depend on this ordering either way.
 */
export function buildEvolutionStudiesQueryVariables(companyId: string): FetchVariables {
  return {
    query: {
      where: { companyId: { eq: companyId } },
      order: buildSortOrder([{ id: 'studyDate', desc: true }]),
      limit: STUDY_SERIES_LIMIT,
      relations: STUDY_RELATIONS,
    },
  };
}

/**
 * Reverses a page fetched newest-first (`order: desc`) back to ascending chronological order — the
 * shape the chart (`PriceEvolutionChart`) and `mapStudyMarkers` expect. Pure, no I/O; does not mutate
 * its input.
 */
export function toChronologicalOrder<T>(rowsNewestFirst: readonly T[]): T[] {
  return [...rowsNewestFirst].reverse();
}

export function buildEvolutionDecisionsQueryVariables(companyId: string): FetchVariables {
  return {
    query: {
      where: { companyId: { eq: companyId } },
      order: buildSortOrder([{ id: 'studyId', desc: false }]),
      limit: DECISION_SERIES_LIMIT,
      relations: { study: true },
    },
  };
}

export function buildEvolutionCompaniesQueryVariables(): FetchVariables {
  return {
    query: {
      offset: 0,
      limit: DEFAULT_PAGE_SIZE,
      order: buildSortOrder([{ id: 'ticker', desc: false }]),
    },
  };
}

// ─── Resolvers ──────────────────────────────────────────────────────────────

export const companiesSelectorResolver: ResolveFn<DataTableData<GapFinderCompany>> = () => {
  const { queryPagination, paginationKey, fields } = COMPANY_LIST_CONFIG;
  return queryPaginate<GapFinderCompany>(
    queryPagination,
    paginationKey,
    fields,
    buildEvolutionCompaniesQueryVariables(),
  );
};

export const evolutionResolver: ResolveFn<EvolutionResolvedData> = (route) => {
  const companyId = route.paramMap.get('companyId');
  if (!companyId) {
    return of({ company: null, prices: [], studies: [], decisions: [] });
  }

  const company$: Observable<GapFinderCompany | null> = queryFindById<GapFinderCompany>(
    COMPANY_DETAIL_CONFIG.queryObject,
    COMPANY_DETAIL_CONFIG.objectKey,
    companyId,
    COMPANY_DETAIL_CONFIG.fields,
  );

  const prices$: Observable<DataTableData<GapFinderHistoricalPrice>> =
    queryPaginate<GapFinderHistoricalPrice>(
      paginateHistoricalPricesQuery,
      'pagination',
      PRICE_FIELDS,
      buildEvolutionPriceQueryVariables(companyId),
    );

  const studies$: Observable<DataTableData<GapFinderStudy>> = queryPaginate<GapFinderStudy>(
    STUDY_LIST_CONFIG.queryPagination,
    STUDY_LIST_CONFIG.paginationKey,
    STUDY_LIST_CONFIG.fields,
    buildEvolutionStudiesQueryVariables(companyId),
  );

  const decisions$: Observable<DataTableData<GapFinderDecision>> = queryPaginate<GapFinderDecision>(
    DECISION_LIST_CONFIG.queryPagination,
    DECISION_LIST_CONFIG.paginationKey,
    DECISION_LIST_CONFIG.fields,
    buildEvolutionDecisionsQueryVariables(companyId),
  );

  return forkJoin({
    company: company$,
    prices: prices$,
    studies: studies$,
    decisions: decisions$,
  }).pipe(
    map(({ company, prices, studies, decisions }) => ({
      company,
      prices: toChronologicalOrder(prices.rows),
      studies: toChronologicalOrder(studies.rows),
      decisions: decisions.rows,
    })),
  );
};
