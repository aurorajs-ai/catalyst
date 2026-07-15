/**
 * Data-access for the V8 "Salud del sistema" view (add-gap-finder-system-health, design D5/D8).
 * Hand-authored — `system-health` is a hand-written protocol flow (NOT a Cliter aggregate), so
 * there is no generated `*_DETAIL_CONFIG` to reuse; both operations use the escape hatch
 * (`inject(Apollo)` directly, catalyst-data-layer "Escape hatch") mirroring `postmortem.graphql.ts`
 * / `decisions.graphql.ts`'s mutation pattern.
 *
 * `SystemHealth` (and its nested shapes) are CLEAN local types (`T | null`, never `undefined`) —
 * the raw `GapFinderSystemHealth` codegen type makes every nullable field optional (e.g.
 * `lastLatencyMs?: Maybe<number>`, i.e. `number | null | undefined`), which the dumb
 * tables/cards (typed strictly `T | null`, matching `NullableValue`) should never have to
 * special-case. `normalizeSystemHealth` below is the single place `undefined` gets collapsed to
 * `null`.
 *
 * `network-only` (design D5/D8): a cached health snapshot would lie about what the crons/sources
 * are doing right now.
 */
import { inject } from '@angular/core';
import type {
  GapFinderSourceRegistryHealthEnum,
  GapFinderStudyRunCurrentStepEnum,
  GapFinderStudyRunStatusEnum,
  GapFinderSystemHealth,
} from '@src/src/app/aurora.types';
import { Apollo } from 'apollo-angular';
import gql from 'graphql-tag';
import { map, type Observable } from 'rxjs';

export interface SourceHealth {
  code: string;
  isActive: boolean;
  health: GapFinderSourceRegistryHealthEnum;
  lastHealthcheck: string | null;
  lastLatencyMs: number | null;
  capabilities: string[];
}

export interface CronHealth {
  job: string;
  cronExpression: string;
  enabled: boolean;
  lastRunAt: string | null;
  lastResult: string | null;
  lastStatus: string;
}

export interface StuckStudyRun {
  id: string;
  ticker: string;
  status: GapFinderStudyRunStatusEnum;
  currentStep: GapFinderStudyRunCurrentStepEnum | null;
  updatedAt: string;
}

export interface RecentFailures {
  count: number;
  lastError: string | null;
}

export interface QuarantineGroup {
  ruleViolated: string;
  source: string;
  count: number;
}

export interface QuarantineHealth {
  total: number;
  groups: QuarantineGroup[];
}

export interface FxFreshness {
  pair: string;
  rateDate: string;
  ingestedAt: string;
}

export interface PipelineHealth {
  stuckRuns: StuckStudyRun[];
  recentFailures: RecentFailures;
  quarantine: QuarantineHealth;
  fxFreshness: FxFreshness[];
}

export interface SystemHealth {
  sources: SourceHealth[];
  crons: CronHealth[];
  pipeline: PipelineHealth;
}

export const systemHealthQuery = gql`
  query GapFinderSystemHealth {
    gapFinderSystemHealth {
      sources {
        code
        isActive
        health
        lastHealthcheck
        lastLatencyMs
        capabilities
      }
      crons {
        job
        cronExpression
        enabled
        lastRunAt
        lastResult
        lastStatus
      }
      pipeline {
        stuckRuns {
          id
          ticker
          status
          currentStep
          updatedAt
        }
        recentFailures {
          count
          lastError
        }
        quarantine {
          total
          groups {
            ruleViolated
            source
            count
          }
        }
        fxFreshness {
          pair
          rateDate
          ingestedAt
        }
      }
    }
  }
`;

export const refreshSourceHealthMutation = gql`
  mutation GapFinderRefreshSourceHealth {
    gapFinderRefreshSourceHealth {
      code
      isActive
      health
      lastHealthcheck
      lastLatencyMs
      capabilities
    }
  }
`;

function normalizeSourceHealth(raw: GapFinderSystemHealth['sources'][number]): SourceHealth {
  return {
    code: raw.code,
    isActive: raw.isActive,
    health: raw.health,
    lastHealthcheck: raw.lastHealthcheck ?? null,
    lastLatencyMs: raw.lastLatencyMs ?? null,
    capabilities: [...raw.capabilities],
  };
}

function normalizeSystemHealth(raw: GapFinderSystemHealth): SystemHealth {
  return {
    sources: raw.sources.map(normalizeSourceHealth),
    crons: raw.crons.map((cron) => ({
      job: cron.job,
      cronExpression: cron.cronExpression,
      enabled: cron.enabled,
      lastRunAt: cron.lastRunAt ?? null,
      lastResult: cron.lastResult ?? null,
      lastStatus: cron.lastStatus,
    })),
    pipeline: {
      stuckRuns: raw.pipeline.stuckRuns.map((run) => ({
        id: run.id,
        ticker: run.ticker,
        status: run.status,
        currentStep: run.currentStep ?? null,
        updatedAt: run.updatedAt,
      })),
      recentFailures: {
        count: raw.pipeline.recentFailures.count,
        lastError: raw.pipeline.recentFailures.lastError ?? null,
      },
      quarantine: {
        total: raw.pipeline.quarantine.total,
        groups: raw.pipeline.quarantine.groups.map((group) => ({
          ruleViolated: group.ruleViolated,
          source: group.source,
          count: group.count,
        })),
      },
      fxFreshness: raw.pipeline.fxFreshness.map((row) => ({
        pair: row.pair,
        rateDate: row.rateDate,
        ingestedAt: row.ingestedAt,
      })),
    },
  };
}

/** MUST be called from an Angular injection context — same contract as `fetchPostMortem`. */
export function fetchSystemHealth(): Observable<SystemHealth> {
  const apollo = inject(Apollo);
  return apollo
    .query<{ gapFinderSystemHealth: GapFinderSystemHealth }>({
      query: systemHealthQuery,
      fetchPolicy: 'network-only', // a cached health snapshot would lie (design D8)
    })
    .pipe(
      map((result) => {
        if (!result.data) {
          throw new Error('[gapFinderSystemHealth] Server returned no data');
        }
        return normalizeSystemHealth(result.data.gapFinderSystemHealth);
      }),
    );
}

/** MUST be called from an Angular injection context. */
export function refreshSourceHealth(): Observable<SourceHealth[]> {
  const apollo = inject(Apollo);
  return apollo
    .mutate<{ gapFinderRefreshSourceHealth: GapFinderSystemHealth['sources'] }>({
      mutation: refreshSourceHealthMutation,
    })
    .pipe(
      map((result) => {
        const data = result.data?.gapFinderRefreshSourceHealth;
        if (!data) {
          throw new Error('[gapFinderRefreshSourceHealth] Server returned no data');
        }
        return data.map(normalizeSourceHealth);
      }),
    );
}
