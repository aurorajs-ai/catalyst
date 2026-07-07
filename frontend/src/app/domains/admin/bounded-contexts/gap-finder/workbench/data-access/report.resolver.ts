/**
 * Fetchers for the V3 verdict-header report route (design.md Decision 2, "Acceso por capa"). Uses
 * FETCHERS (`queryFindById`/`queryPaginate`), never composables — resolvers have no lifecycle for
 * signals (catalyst-data-layer skill, "Resolver pattern"). Reuses the GENERATED
 * `STUDY_DETAIL_CONFIG`/`STUDY_LIST_CONFIG` via the `study` module barrel (HR-CODEGEN-001: reuse,
 * not duplicate).
 *
 * GOTCHA (memory `graphql_fields_vs_sequelize_include`, design.md technical check 1): the `company`
 * sub-selection already present in `STUDY_*_CONFIG.fields` does NOT by itself eager-load the
 * relation — the backend resolver needs a `constraint`/`query.relations` node naming it explicitly,
 * or `study.company` comes back `null`. Both fetchers below pass `getRelationsNode(...)` built from
 * the study module's OWN standalone columns (the `company.ticker` column already declares
 * `relation: { association: 'company' }`), the exact pattern `studyListResolver` uses — reusing it
 * here instead of hand-rolling `{ company: true }` keeps the two resolvers from drifting apart.
 */
import { type ResolveFn } from '@angular/router';
import {
  buildSortOrder,
  getRelationsNode,
  queryFindById,
  queryPaginate,
  type DataTableData,
  type FetchVariables,
  type QueryStatement,
} from '@aurora';
import { type GapFinderStudy } from '@src/src/app/aurora.types';
import { of } from 'rxjs';
import { getStudyStandaloneColumns, STUDY_DETAIL_CONFIG, STUDY_LIST_CONFIG } from '../../study';

/**
 * The selector shows recent studies for cross-company triage, not a full paginated history — a
 * generous but acotado batch keeps the query cheap while covering the analyst's recent activity.
 */
export const RECENT_STUDIES_FETCH_LIMIT = 25;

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

/** Shared query shape between the selector resolver's pre-load and any future re-fetch. */
export function buildRecentStudiesQueryVariables(): FetchVariables {
  return {
    query: {
      offset: 0,
      limit: RECENT_STUDIES_FETCH_LIMIT,
      order: buildSortOrder([{ id: 'studyDate', desc: true }]),
      relations: STUDY_RELATIONS,
    },
  };
}

export const recentStudiesResolver: ResolveFn<DataTableData<GapFinderStudy>> = () => {
  const { queryPagination, paginationKey, fields } = STUDY_LIST_CONFIG;
  return queryPaginate<GapFinderStudy>(
    queryPagination,
    paginationKey,
    fields,
    buildRecentStudiesQueryVariables(),
  );
};

export const studyReportResolver: ResolveFn<GapFinderStudy | null> = (route) => {
  const id = route.paramMap.get('id');
  if (!id) return of(null);

  const { queryObject, objectKey, fields } = STUDY_DETAIL_CONFIG;
  return queryFindById<GapFinderStudy>(queryObject, objectKey, id, fields, {
    constraint: buildStudyReportConstraint(),
  });
};
