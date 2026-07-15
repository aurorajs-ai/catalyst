/**
 * Data-access for the V7 "Costes de IA" view (add-gap-finder-ai-costs-view, design D1/D6/D10).
 * Hand-authored — `ai-costs` is a hand-written protocol flow (NOT a Cliter aggregate), so there is
 * no generated `*_DETAIL_CONFIG` to reuse for the query; both operations use the escape hatch
 * (`inject(Apollo)` directly, catalyst-data-layer "Escape hatch"), mirroring
 * `system-health.graphql.ts`. The mutation reuses the ALREADY-GENERATED
 * `gapFinderUpdateAiTaskConfigById` (input type from `@src/src/app/aurora.types`, no new backend
 * write surface).
 *
 * `AiCosts` (and its nested shapes) are CLEAN local types (`T | null`, never `undefined`) — the raw
 * `GapFinderAiCosts` codegen type makes every nullable field optional (`Maybe<T>`), which the dumb
 * stat renderers / `task-model-selector` (typed strictly `T | null`, matching `NullableValue`)
 * should never have to special-case. `normalizeAiCosts` below is the single place `undefined` gets
 * collapsed to `null`.
 *
 * `network-only` (design D10): a cached cost snapshot would lie after a new AI-backed study or a
 * selector edit — the page's `load()` always refetches from the server.
 */
import { inject } from '@angular/core';
import type {
  GapFinderAiCosts,
  GapFinderUpdateAiTaskConfigByIdInput,
} from '@src/src/app/aurora.types';
import { Apollo } from 'apollo-angular';
import gql from 'graphql-tag';
import { map, type Observable } from 'rxjs';

export interface AiCostsBudget {
  monthToDateUsd: number;
  budgetUsd: number | null;
  unpricedCalls: number;
}

export interface AiCostsMonthlyProvider {
  month: string;
  provider: string;
  costUsd: number;
  unpricedCalls: number;
}

export interface AiCostsTask {
  id: string;
  task: string;
  provider: string;
  model: string;
  monthCostUsd: number;
  unitCostUsd: number | null;
  unpricedCalls: number;
}

export interface AiCostsModelOption {
  provider: string;
  model: string;
}

export interface AiCosts {
  budget: AiCostsBudget;
  monthlyProviderCosts: AiCostsMonthlyProvider[];
  meanCostPerStudyUsd: number | null;
  meanCostPerStudyDeltaUsd: number | null;
  tasks: AiCostsTask[];
  availableModels: AiCostsModelOption[];
  totalCalls: number;
}

export const aiCostsQuery = gql`
  query GapFinderAiCosts {
    gapFinderAiCosts {
      budget {
        monthToDateUsd
        budgetUsd
        unpricedCalls
      }
      monthlyProviderCosts {
        month
        provider
        costUsd
        unpricedCalls
      }
      meanCostPerStudyUsd
      meanCostPerStudyDeltaUsd
      tasks {
        id
        task
        provider
        model
        monthCostUsd
        unitCostUsd
        unpricedCalls
      }
      availableModels {
        provider
        model
      }
      totalCalls
    }
  }
`;

export const updateAiTaskConfigMutation = gql`
  mutation GapFinderUpdateAiTaskConfigById($payload: GapFinderUpdateAiTaskConfigByIdInput!) {
    gapFinderUpdateAiTaskConfigById(payload: $payload) {
      id
      provider
      model
    }
  }
`;

function normalizeAiCosts(raw: GapFinderAiCosts): AiCosts {
  return {
    budget: {
      monthToDateUsd: raw.budget.monthToDateUsd,
      budgetUsd: raw.budget.budgetUsd ?? null,
      unpricedCalls: raw.budget.unpricedCalls,
    },
    monthlyProviderCosts: raw.monthlyProviderCosts.map((bucket) => ({
      month: bucket.month,
      provider: bucket.provider,
      costUsd: bucket.costUsd,
      unpricedCalls: bucket.unpricedCalls,
    })),
    meanCostPerStudyUsd: raw.meanCostPerStudyUsd ?? null,
    meanCostPerStudyDeltaUsd: raw.meanCostPerStudyDeltaUsd ?? null,
    tasks: raw.tasks.map((task) => ({
      id: task.id,
      task: task.task,
      provider: task.provider,
      model: task.model,
      monthCostUsd: task.monthCostUsd,
      unitCostUsd: task.unitCostUsd ?? null,
      unpricedCalls: task.unpricedCalls,
    })),
    availableModels: raw.availableModels.map((option) => ({
      provider: option.provider,
      model: option.model,
    })),
    totalCalls: raw.totalCalls,
  };
}

/** MUST be called from an Angular injection context — same contract as `fetchSystemHealth`. */
export function fetchAiCosts(): Observable<AiCosts> {
  const apollo = inject(Apollo);
  return apollo
    .query<{ gapFinderAiCosts: GapFinderAiCosts }>({
      query: aiCostsQuery,
      fetchPolicy: 'network-only', // a cached cost snapshot would lie (design D10)
    })
    .pipe(
      map((result) => {
        if (!result.data) {
          throw new Error('[gapFinderAiCosts] Server returned no data');
        }
        return normalizeAiCosts(result.data.gapFinderAiCosts);
      }),
    );
}

export interface UpdatedAiTaskConfig {
  id: string;
  provider: string;
  model: string;
}

/**
 * MUST be called from an Angular injection context. The page owns BOTH this call and the refetch
 * (design D6 — NOT optimistic: a config that fails to persist must never render as applied).
 */
export function updateAiTaskConfig(
  id: string,
  provider: string,
  model: string,
): Observable<UpdatedAiTaskConfig> {
  const apollo = inject(Apollo);
  const payload: GapFinderUpdateAiTaskConfigByIdInput = { id, provider, model };

  return apollo
    .mutate<{ gapFinderUpdateAiTaskConfigById: UpdatedAiTaskConfig }>({
      mutation: updateAiTaskConfigMutation,
      variables: { payload },
    })
    .pipe(
      map((result) => {
        const data = result.data?.gapFinderUpdateAiTaskConfigById;
        if (!data) {
          throw new Error('[gapFinderUpdateAiTaskConfigById] Server returned no data');
        }
        return data;
      }),
    );
}
