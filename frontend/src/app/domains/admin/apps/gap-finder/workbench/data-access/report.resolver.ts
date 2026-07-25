/**
 * Fetchers for the V3 verdict-header report route (design.md Decision 2, "Acceso por capa"). Uses
 * FETCHERS (`queryFindById`/`queryPaginate`), never composables — resolvers have no lifecycle for
 * signals (catalyst-data-layer skill, "Resolver pattern"). Reuses the GENERATED
 * `STUDY_DETAIL_CONFIG`/`STUDY_LIST_CONFIG` via the `study` module barrel (HR-CODEGEN-001: reuse,
 * not duplicate).
 *
 * GOTCHA (memory `graphql_fields_vs_sequelize_include`, design.md technical check 1): the `company`
 * sub-selection already present in the study's query fragment does NOT by itself eager-load the
 * relation — the backend resolver needs a `constraint`/`query.relations` node naming it explicitly,
 * or `study.company` comes back `null`. Both fetchers below pass `getRelationsNode(...)` built from
 * the study module's OWN standalone columns (the `company.ticker` column already declares
 * `relation: { association: 'company' }`), the exact pattern `studyListResolver` uses — reusing it
 * here instead of hand-rolling `{ company: true }` keeps the two resolvers from drifting apart.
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
  type QueryStatement,
} from '@aurora';
import { type GapFinderStudy } from '@src/src/app/aurora.types';
import { map, of } from 'rxjs';
import { getStudyStandaloneColumns, STUDY_DETAIL_CONFIG, STUDY_LIST_CONFIG } from '../../study';

const STUDY_RELATIONS = getRelationsNode(getStudyStandaloneColumns());

/**
 * The `constraint` that eager-loads the `company` relation on a study fetch (design.md technical
 * check 1). Exported so the report page's `retry()` re-fetch uses the EXACT same constraint the
 * resolver applies — the field selection alone does NOT trigger the eager-load (memory
 * `graphql_fields_vs_sequelize_include`).
 */
export function buildStudyReportConstraint(): QueryStatement {
  return { relations: STUDY_RELATIONS };
}

/**
 * Query variables for the report-selector table's FIRST page — `studyDate desc`, the SAME default
 * page size `usePaginatedDataTable` seeds the table with, and the `company` relation. Subsequent
 * pages/sorts/filters are refetched by `usePaginatedDataTable` itself (`report-selector.page.ts`),
 * this function only covers the resolver's pre-load.
 */
export function buildRecentStudiesQueryVariables(): FetchVariables {
  return {
    query: {
      offset: 0,
      limit: DEFAULT_PAGE_SIZE,
      order: buildSortOrder([{ id: 'studyDate', desc: true }]),
      relations: STUDY_RELATIONS,
    },
  };
}

export const recentStudiesResolver: ResolveFn<DataTableData<GapFinderStudy>> = () => {
  const { queryPagination, paginationKey } = STUDY_LIST_CONFIG;
  return queryPaginate<GapFinderStudy>(
    queryPagination,
    paginationKey,
    buildRecentStudiesQueryVariables(),
  );
};

export const studyReportResolver: ResolveFn<GapFinderStudy | null> = (route) => {
  const id = route.paramMap.get('id');
  if (!id) return of(null);

  const { queryObject, objectKey } = STUDY_DETAIL_CONFIG;
  return queryFindById(queryObject, objectKey, id, {
    constraint: buildStudyReportConstraint(),
  }).pipe(map((item) => (item ?? null) as GapFinderStudy | null));
};
