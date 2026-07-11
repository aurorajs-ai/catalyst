/**
 * Data-access for the V2 "Lanzar estudio" launch view (add-gap-finder-study-pipeline, design D8).
 * Hand-authored — `pipeline` is a hand-written protocol flow (NOT a Cliter aggregate), so there is
 * no generated `*_LIST_CONFIG`/`*_DETAIL_CONFIG` to reuse (mirrors `evolution.graphql.ts`'s
 * rationale for the workbench-local historical-price query). All three operations use the escape
 * hatch (`inject(Apollo)` directly, catalyst-data-layer "Escape hatch") — none returns a CRUD
 * entity shape the generic `mutateCreate`/`queryFind`/`queryGet` fetchers are built around, the
 * same reasoning `execute-report.fetcher.ts` documents for its own custom-shape mutation.
 *
 * The run-progress poll calls the EXISTING generated `gapFinderFindStudyRunById` query (design D2
 * — no new backend read is added for it) but with a NARROW, hand-picked field selection
 * (`status currentStep studyId error`) instead of `study-run.detail-config.ts`'s generated
 * `STUDY_RUN_DETAIL_CONFIG.fields`, which pulls the ENTIRE nested `study {...}` report — wasteful
 * to re-fetch every `POLL_INTERVAL_MS` while the run is in flight (same "workbench-local narrow
 * query" rationale `evolution.graphql.ts` documents for `paginateHistoricalPricesQuery`).
 */
import { inject } from '@angular/core';
import { Apollo } from 'apollo-angular';
import gql from 'graphql-tag';
import { map, type Observable } from 'rxjs';
import type {
  GapFinderLaunchStudyInput,
  GapFinderLaunchStudyResponse,
  GapFinderPeersPreviewResult,
  GapFinderValidateTickerResult,
} from '@src/src/app/aurora.types';
import type { StudyRunSnapshot } from './launch.types';

export const launchStudyMutation = gql`
  mutation GapFinderLaunchStudy($payload: GapFinderLaunchStudyInput!) {
    gapFinderLaunchStudy(payload: $payload) {
      runId
      status
      existingRecentStudy {
        studyId
        studyDate
        verdict
      }
    }
  }
`;

export const validateTickerQuery = gql`
  query GapFinderValidateTicker($ticker: GraphQLString!) {
    gapFinderValidateTicker(ticker: $ticker) {
      valid
      name
      exchange
      currency
    }
  }
`;

export const peersPreviewQuery = gql`
  query GapFinderPeersPreview($ticker: GraphQLString!) {
    gapFinderPeersPreview(ticker: $ticker) {
      peers {
        ticker
      }
    }
  }
`;

export function launchStudy(
  payload: GapFinderLaunchStudyInput,
): Observable<GapFinderLaunchStudyResponse> {
  const apollo = inject(Apollo);
  return apollo
    .mutate<{ gapFinderLaunchStudy: GapFinderLaunchStudyResponse }>({
      mutation: launchStudyMutation,
      variables: { payload },
    })
    .pipe(
      map((result) => {
        const data = result.data?.gapFinderLaunchStudy;
        if (!data) {
          throw new Error('[gapFinderLaunchStudy] Server returned no data');
        }
        return data;
      }),
    );
}

export function validateTicker(ticker: string): Observable<GapFinderValidateTickerResult> {
  const apollo = inject(Apollo);
  return apollo
    .query<{ gapFinderValidateTicker: GapFinderValidateTickerResult }>({
      query: validateTickerQuery,
      variables: { ticker },
      fetchPolicy: 'network-only',
    })
    .pipe(
      map((result) => {
        if (!result.data) {
          throw new Error('[gapFinderValidateTicker] Server returned no data');
        }
        return result.data.gapFinderValidateTicker;
      }),
    );
}

export function peersPreview(ticker: string): Observable<GapFinderPeersPreviewResult> {
  const apollo = inject(Apollo);
  return apollo
    .query<{ gapFinderPeersPreview: GapFinderPeersPreviewResult }>({
      query: peersPreviewQuery,
      variables: { ticker },
      fetchPolicy: 'network-only',
    })
    .pipe(
      map((result) => {
        if (!result.data) {
          throw new Error('[gapFinderPeersPreview] Server returned no data');
        }
        return result.data.gapFinderPeersPreview;
      }),
    );
}

export const pollStudyRunQuery = gql`
  query GapFinderPollStudyRun($id: ID) {
    object: gapFinderFindStudyRunById(id: $id) {
      status
      currentStep
      studyId
      error
    }
  }
`;

/** MUST be called from an Angular injection context — same contract as `launchStudy`/`validateTicker`. */
export function fetchStudyRunSnapshot(runId: string): Observable<StudyRunSnapshot> {
  const apollo = inject(Apollo);
  return apollo
    .query<{ object: StudyRunSnapshot | null }>({
      query: pollStudyRunQuery,
      variables: { id: runId },
      fetchPolicy: 'network-only',
    })
    .pipe(
      map((result) => {
        if (!result.data?.object) {
          throw new Error(`[gapFinderFindStudyRunById] run "${runId}" not found`);
        }
        return result.data.object;
      }),
    );
}
