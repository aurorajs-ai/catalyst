/**
 * Resolver for the V5 decisions route variant WITH study context
 * (`/gap-finder/workbench/decisions/:studyId`, design D1): pre-loads the study (+ company, via
 * the SAME eager-load constraint the V3 report uses — memory
 * `graphql_fields_vs_sequelize_include`) so the DecisionFlow renders anchored to it. The bare
 * `decisions` route has NO resolver: the surveillance snapshot is fetched by the page itself
 * (it must be refetchable after every decision/close/archive action).
 *
 * Uses a FETCHER (`queryFindById`), never a composable — resolvers have no lifecycle for
 * signals (catalyst-data-layer, "Resolver pattern"; calque `studyReportResolver`).
 */
import { type ResolveFn } from '@angular/router';
import { queryFindById } from '@aurora';
import { type GapFinderStudy } from '@src/src/app/aurora.types';
import { map, of } from 'rxjs';
import { STUDY_DETAIL_CONFIG } from '../../study';
import { buildStudyReportConstraint } from './report.resolver';

export const decisionsStudyResolver: ResolveFn<GapFinderStudy | null> = (route) => {
  const studyId = route.paramMap.get('studyId');
  if (!studyId) return of(null);

  const { queryObject, objectKey } = STUDY_DETAIL_CONFIG;
  return queryFindById(queryObject, objectKey, studyId, {
    constraint: buildStudyReportConstraint(),
  }).pipe(map((item) => (item ?? null) as GapFinderStudy | null));
};
