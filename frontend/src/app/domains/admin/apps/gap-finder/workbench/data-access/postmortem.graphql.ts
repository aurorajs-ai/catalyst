/**
 * Data-access for the V6 "Post-mortem" view (add-gap-finder-postmortem-review, design D7).
 * Hand-authored — `judgment` is a hand-written protocol flow (NOT a Cliter aggregate), so there is
 * no generated `*_DETAIL_CONFIG` to reuse; the escape hatch (`inject(Apollo)` directly,
 * catalyst-data-layer "Escape hatch") mirrors `decisions.graphql.ts`'s `fetchSurveillanceSnapshot`.
 *
 * `network-only`: a cached post-mortem would lie — the whole point of this view is honesty about
 * what the shadow has (or hasn't) matured.
 *
 * `PostMortem` is a CLEAN local shape (`number | null`, never `undefined`) — the raw
 * `GapFinderPostMortem` codegen type makes every nullable field optional (`meanReturnPct?:
 * Maybe<number>`, i.e. `number | null | undefined`), which the dumb card components (typed
 * strictly `number | null`, matching `NullableValue`) should never have to special-case.
 * `normalizePostMortem` below is the single place `undefined` gets collapsed to `null`.
 */
import { inject } from '@angular/core';
import type {
  GapFinderDecisionDiscardCategoryEnum,
  GapFinderPositionExitReasonEnum,
  GapFinderPostMortem,
  GapFinderStudyVerdictEnum,
} from '@src/src/app/aurora.types';
import { Apollo } from 'apollo-angular';
import gql from 'graphql-tag';
import { map, type Observable } from 'rxjs';

export interface PostMortem {
  omissionCostByCategory: Array<{
    discardCategory: GapFinderDecisionDiscardCategoryEnum;
    meanReturnPct: number | null;
    n: number;
  }>;
  waitEfficacy: {
    reachedExecuted: number;
    reachedNotExecuted: number;
    notReached: number;
  };
  positionsPnl: {
    overall: {
      meanRealizedPnlPct: number | null;
      n: number;
      alphaVsSectorPct: number | null;
      alphaVsMarketPct: number | null;
    };
    byExitReason: Array<{
      exitReason: GapFinderPositionExitReasonEnum;
      meanRealizedPnlPct: number | null;
      n: number;
    }>;
  };
  postSaleReturn: {
    meanDeltaPct: number | null;
    n: number;
  };
  hitRateByVerdict: Array<{
    verdict: GapFinderStudyVerdictEnum;
    rate: number | null;
    n: number;
  }>;
}

export const postMortemQuery = gql`
  query GapFinderPostMortem {
    gapFinderPostMortem {
      omissionCostByCategory {
        discardCategory
        meanReturnPct
        n
      }
      waitEfficacy {
        reachedExecuted
        reachedNotExecuted
        notReached
      }
      positionsPnl {
        overall {
          meanRealizedPnlPct
          n
          alphaVsSectorPct
          alphaVsMarketPct
        }
        byExitReason {
          exitReason
          meanRealizedPnlPct
          n
        }
      }
      postSaleReturn {
        meanDeltaPct
        n
      }
      hitRateByVerdict {
        verdict
        rate
        n
      }
    }
  }
`;

function normalizePostMortem(raw: GapFinderPostMortem): PostMortem {
  return {
    omissionCostByCategory: raw.omissionCostByCategory.map((bucket) => ({
      discardCategory: bucket.discardCategory,
      meanReturnPct: bucket.meanReturnPct ?? null,
      n: bucket.n,
    })),
    waitEfficacy: { ...raw.waitEfficacy },
    positionsPnl: {
      overall: {
        meanRealizedPnlPct: raw.positionsPnl.overall.meanRealizedPnlPct ?? null,
        n: raw.positionsPnl.overall.n,
        alphaVsSectorPct: raw.positionsPnl.overall.alphaVsSectorPct ?? null,
        alphaVsMarketPct: raw.positionsPnl.overall.alphaVsMarketPct ?? null,
      },
      byExitReason: raw.positionsPnl.byExitReason.map((bucket) => ({
        exitReason: bucket.exitReason,
        meanRealizedPnlPct: bucket.meanRealizedPnlPct ?? null,
        n: bucket.n,
      })),
    },
    postSaleReturn: {
      meanDeltaPct: raw.postSaleReturn.meanDeltaPct ?? null,
      n: raw.postSaleReturn.n,
    },
    hitRateByVerdict: raw.hitRateByVerdict.map((bucket) => ({
      verdict: bucket.verdict,
      rate: bucket.rate ?? null,
      n: bucket.n,
    })),
  };
}

/** MUST be called from an Angular injection context — same contract as `fetchSurveillanceSnapshot`. */
export function fetchPostMortem(): Observable<PostMortem> {
  const apollo = inject(Apollo);
  return apollo
    .query<{ gapFinderPostMortem: GapFinderPostMortem }>({
      query: postMortemQuery,
      fetchPolicy: 'network-only',
    })
    .pipe(
      map((result) => {
        if (!result.data) {
          throw new Error('[gapFinderPostMortem] Server returned no data');
        }
        return normalizePostMortem(result.data.gapFinderPostMortem);
      }),
    );
}
