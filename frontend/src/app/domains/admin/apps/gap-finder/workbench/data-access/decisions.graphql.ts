/**
 * Data-access for the V5 "Decisiones y watchlist" view (add-gap-finder-decisions-watchlist,
 * design D7). Hand-authored — `judgment` is a hand-written protocol flow (NOT a Cliter
 * aggregate), so there is no generated `*_LIST_CONFIG`/`*_DETAIL_CONFIG` to reuse; the three
 * operations use the escape hatch (`inject(Apollo)` directly, catalyst-data-layer "Escape
 * hatch") because none returns a CRUD entity shape the generic fetchers are built around —
 * mirrors `launch.graphql.ts`'s rationale for the pipeline flow.
 *
 * Note `gapFinderRecordDecision` sends NO price for the decision: `priceAtDecision` is resolved
 * SERVER-side from the live source at record time (design D5) — a client-sent price would be
 * fabricable.
 */
import { inject } from '@angular/core';
import type {
  GapFinderClosePositionInput,
  GapFinderClosePositionResponse,
  GapFinderRecordDecisionInput,
  GapFinderRecordDecisionResponse,
  GapFinderSurveillanceSnapshot,
} from '@src/src/app/aurora.types';
import { Apollo } from 'apollo-angular';
import gql from 'graphql-tag';
import { map, type Observable } from 'rxjs';

export const surveillanceSnapshotQuery = gql`
  query GapFinderSurveillanceSnapshot {
    gapFinderSurveillanceSnapshot {
      watchlist {
        watchlistItemId
        status
        createdAt
        nextEarnings
        notes
        company {
          id
          ticker
          name
        }
        decision {
          id
          outcome
          comment
          waitKind
          interestPriceLow
          interestPriceHigh
          ownThesis
          priceAtDecision
        }
        quote
        degraded
        range {
          inRange
          distancePct
        }
        killCriteria {
          criterion
          auto
          status
          metric
          threshold
          direction
          triggeredAt
        }
        earningsNear
      }
      positions {
        positionId
        company {
          id
          ticker
          name
        }
        decision {
          id
          outcome
          comment
          priceAtDecision
        }
        entryPrice
        quantity
        quote
        degraded
        latentPnl {
          latentPnl
          latentPnlPct
        }
        killCriteria {
          criterion
          auto
          status
          metric
          threshold
          direction
          triggeredAt
        }
      }
    }
  }
`;

export const recordDecisionMutation = gql`
  mutation GapFinderRecordDecision($payload: GapFinderRecordDecisionInput!) {
    gapFinderRecordDecision(payload: $payload) {
      decisionId
      outcome
      watchlistItemId
      positionId
      positionEventId
    }
  }
`;

export const closePositionMutation = gql`
  mutation GapFinderClosePosition($payload: GapFinderClosePositionInput!) {
    gapFinderClosePosition(payload: $payload) {
      positionId
      status
      realizedPnl
      realizedPnlPct
    }
  }
`;

/** MUST be called from an Angular injection context — same contract as `launchStudy`. */
export function fetchSurveillanceSnapshot(): Observable<GapFinderSurveillanceSnapshot> {
  const apollo = inject(Apollo);
  return apollo
    .query<{ gapFinderSurveillanceSnapshot: GapFinderSurveillanceSnapshot }>({
      query: surveillanceSnapshotQuery,
      fetchPolicy: 'network-only', // live evaluation — a cached snapshot would lie
    })
    .pipe(
      map((result) => {
        if (!result.data) {
          throw new Error('[gapFinderSurveillanceSnapshot] Server returned no data');
        }
        return result.data.gapFinderSurveillanceSnapshot;
      }),
    );
}

/** MUST be called from an Angular injection context. */
export function recordDecision(
  payload: GapFinderRecordDecisionInput,
): Observable<GapFinderRecordDecisionResponse> {
  const apollo = inject(Apollo);
  return apollo
    .mutate<{ gapFinderRecordDecision: GapFinderRecordDecisionResponse }>({
      mutation: recordDecisionMutation,
      variables: { payload },
    })
    .pipe(
      map((result) => {
        const data = result.data?.gapFinderRecordDecision;
        if (!data) {
          throw new Error('[gapFinderRecordDecision] Server returned no data');
        }
        return data;
      }),
    );
}

/** MUST be called from an Angular injection context. */
export function closePosition(
  payload: GapFinderClosePositionInput,
): Observable<GapFinderClosePositionResponse> {
  const apollo = inject(Apollo);
  return apollo
    .mutate<{ gapFinderClosePosition: GapFinderClosePositionResponse }>({
      mutation: closePositionMutation,
      variables: { payload },
    })
    .pipe(
      map((result) => {
        const data = result.data?.gapFinderClosePosition;
        if (!data) {
          throw new Error('[gapFinderClosePosition] Server returned no data');
        }
        return data;
      }),
    );
}
