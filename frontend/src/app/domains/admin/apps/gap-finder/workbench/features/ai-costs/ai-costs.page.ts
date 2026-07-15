/**
 * V7 · Costes de IA (add-gap-finder-ai-costs-view, design D1/D10/D11,
 * `design_handoff_valuation_gap_finder/README.md` §V7). Closes the Valuation Gap Finder program at
 * 9/9 views. Composes the workbench foundations — `WorkbenchPageHeader`, `WorkbenchPageShell` (5
 * states, this page uses loading/error/empty/normal — no `degraded`, design D10), `WorkbenchCard` —
 * around the honest, server-aggregated `gapFinderAiCosts` query. It is a DATA view (dashboard-
 * style, no `:id` selector), hence `WorkbenchPageShell` instead of the `au-data-table` list pattern.
 *
 * `network-only` fetch (design D10): a cached cost snapshot would lie after a new AI-backed study
 * or a selector edit. The page owns the translated strings and every derive (design D8 convention);
 * every child (`SpendStat`, `MeanCostStat`, `BudgetProgressStat`, `AiCostStackedBars`,
 * `TaskModelSelector`) is a dumb renderer.
 *
 * State: `loading` while fetching, `error` after a failed fetch, `empty` when `totalCalls === 0`
 * (design D10 — UNLIKE health, this IS a legitimate empty state: the AI layer is inert until an
 * operator triggers AI-backed studies), `normal` otherwise.
 *
 * Layout: fila de 3 stats + fila `1.3fr 1fr` con las barras apiladas (ECharts) + el selector
 * tarea→modelo (handoff §V7).
 */
import { Component, computed, inject, Injector, runInInjectionContext, signal } from '@angular/core';
import { listContainerClass, useBreadcrumbs } from '@aurora';
import { provideTranslocoScope, TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { provideIcons } from '@ng-icons/core';
import { lucideCoins } from '@ng-icons/lucide';
import { Observable, tap } from 'rxjs';
import {
  fetchAiCosts,
  updateAiTaskConfig,
  type AiCosts,
} from '../../data-access/ai-costs.graphql';
import { AiCostStackedBars } from '../../ui/ai-cost-stacked-bars/ai-cost-stacked-bars.component';
import type { TaskModelChange } from '../../ui/task-model-selector/task-model-selector.flow';
import { applyTaskModelChange } from '../../ui/task-model-selector/task-model-selector.flow';
import { TaskModelSelector } from '../../ui/task-model-selector/task-model-selector.component';
import { WorkbenchCard } from '../../ui/workbench-card/workbench-card.component';
import { WorkbenchPageHeader } from '../../ui/workbench-page-header/workbench-page-header.component';
import { WorkbenchPageShell } from '../../ui/workbench-page-shell/workbench-page-shell.component';
import { deriveAiCostsState } from './ai-costs.derive';
import { BudgetProgressStat } from './budget-progress-stat.component';
import { MeanCostStat } from './mean-cost-stat.component';
import { SpendStat } from './spend-stat.component';

const EMPTY_AI_COSTS: AiCosts = {
  budget: { monthToDateUsd: 0, budgetUsd: null, unpricedCalls: 0 },
  monthlyProviderCosts: [],
  meanCostPerStudyUsd: null,
  meanCostPerStudyDeltaUsd: null,
  tasks: [],
  availableModels: [],
  totalCalls: 0,
};

@Component({
  selector: 'au-ai-costs-page',
  imports: [
    TranslocoDirective,
    WorkbenchPageHeader,
    WorkbenchPageShell,
    WorkbenchCard,
    SpendStat,
    MeanCostStat,
    BudgetProgressStat,
    AiCostStackedBars,
    TaskModelSelector,
  ],
  providers: [provideIcons({ lucideCoins }), provideTranslocoScope('gap-finder')],
  host: { class: 'block' },
  template: `
    <div
      *transloco="let t; scope: 'gap-finder'"
      [class]="containerClass"
    >
      <au-workbench-page-header
        [title]="t('gap-finder.ai-costs.Title')"
        [subtitle]="t('gap-finder.ai-costs.Subtitle')"
        icon="lucideCoins"
      />

      <au-workbench-page-shell
        [state]="state()"
        [errorTitle]="t('gap-finder.workbench.ErrorTitle')"
        [errorMessage]="t('gap-finder.workbench.ErrorMessage')"
        [retryLabel]="t('gap-finder.workbench.Retry')"
        [healthUrl]="'/gap-finder/workbench/health'"
        [healthLinkLabel]="t('gap-finder.workbench.SystemHealthLink')"
        [emptyTitle]="t('gap-finder.ai-costs.EmptyTitle')"
        [emptyDescription]="t('gap-finder.ai-costs.EmptyDescription')"
        [emptyActionLabel]="t('gap-finder.workbench.Retry')"
        (retry)="load()"
        (emptyAction)="load()"
      >
        <!-- Row 1: 3 stats (handoff §V7) -->
        <div class="grid gap-4 md:grid-cols-3">
          <au-workbench-card [heading]="t('gap-finder.ai-costs.SpendTitle')">
            <au-spend-stat
              [monthToDateUsd]="aiCosts().budget.monthToDateUsd"
              [budgetUsd]="aiCosts().budget.budgetUsd"
              [ofBudgetLabel]="t('gap-finder.ai-costs.OfBudget')"
              [budgetedLabel]="t('gap-finder.ai-costs.Budgeted')"
              [budgetUnconfiguredLabel]="t('gap-finder.ai-costs.BudgetUnconfigured')"
            />
          </au-workbench-card>

          <au-workbench-card [heading]="t('gap-finder.ai-costs.MeanCostTitle')">
            <au-mean-cost-stat
              [meanCostPerStudyUsd]="aiCosts().meanCostPerStudyUsd"
              [meanCostPerStudyDeltaUsd]="aiCosts().meanCostPerStudyDeltaUsd"
              [vsLastMonthLabel]="t('gap-finder.ai-costs.VsLastMonth')"
              [noDataLabel]="t('gap-finder.workbench.NoData')"
            />
          </au-workbench-card>

          <au-workbench-card [heading]="t('gap-finder.ai-costs.BudgetTitle')">
            <au-budget-progress-stat
              [monthToDateUsd]="aiCosts().budget.monthToDateUsd"
              [budgetUsd]="aiCosts().budget.budgetUsd"
              [title]="t('gap-finder.ai-costs.BudgetTitle')"
              [unconfiguredLabel]="t('gap-finder.ai-costs.BudgetUnconfigured')"
              [thresholdReachedLabel]="t('gap-finder.ai-costs.ThresholdReached')"
            />
          </au-workbench-card>
        </div>

        <!-- Row 2: stacked bars (1.3fr) + task-model selector (1fr), handoff §V7 -->
        <div
          class="mt-4 grid gap-4"
          style="grid-template-columns: 1.3fr 1fr"
        >
          <au-workbench-card [heading]="t('gap-finder.ai-costs.ChartTitle')">
            <au-ai-cost-stacked-bars [monthlyProviderCosts]="aiCosts().monthlyProviderCosts" />
          </au-workbench-card>

          <au-workbench-card [heading]="t('gap-finder.ai-costs.SelectorTitle')">
            <au-task-model-selector
              [tasks]="aiCosts().tasks"
              [availableModels]="aiCosts().availableModels"
              [monthlyCostLabel]="t('gap-finder.ai-costs.MonthlyCost')"
              [unitCostLabel]="t('gap-finder.ai-costs.UnitCost')"
              [unpricedChipLabel]="t('gap-finder.ai-costs.UnpricedChip')"
              [noDataLabel]="t('gap-finder.workbench.NoData')"
              (modelSelected)="onModelSelected($event)"
            />
            <p class="text-muted-foreground mt-3 text-xs italic">
              {{ t('gap-finder.ai-costs.AppliesToNextStudies') }}
            </p>
          </au-workbench-card>
        </div>
      </au-workbench-page-shell>
    </div>
  `,
})
export default class AiCostsPage {
  private readonly transloco = inject(TranslocoService);
  private readonly injector = inject(Injector);

  protected readonly containerClass = listContainerClass('standalone');

  private readonly breadcrumb = useBreadcrumbs([
    { translation: 'navigation.ValuationGapFinder' },
    { translation: 'navigation.AiCosts' },
  ]);

  private readonly loading = signal(true);
  private readonly hasFetchError = signal(false);
  readonly aiCosts = signal<AiCosts>(EMPTY_AI_COSTS);

  readonly state = computed(() =>
    deriveAiCostsState({
      loading: this.loading(),
      error: this.hasFetchError(),
      totalCalls: this.aiCosts().totalCalls,
    }),
  );

  constructor() {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.hasFetchError.set(false);
    // `tap`'s error branch below already updates the signals — this empty handler only prevents
    // RxJS from re-throwing the (already-handled) error as an unhandled exception.
    this.fetchAndApply().subscribe({ error: () => {} });
  }

  /**
   * Fetches `gapFinderAiCosts` and applies the result to the page's own signals — the single
   * fetch+apply routine `load()` and the selector's refetch (below) both reuse (design D10: "el
   * botón/acción de refetch tras la mutation del selector reusa el mismo load()").
   */
  private fetchAndApply(): Observable<AiCosts> {
    return runInInjectionContext(this.injector, () => fetchAiCosts()).pipe(
      tap({
        next: (aiCosts) => {
          this.aiCosts.set(aiCosts);
          this.hasFetchError.set(false);
          this.loading.set(false);
        },
        error: () => {
          this.hasFetchError.set(true);
          this.loading.set(false);
        },
      }),
    );
  }

  /**
   * Selector edit (design D6): mutate THEN refetch — NOT optimistic. A failed refetch after a
   * successful mutation falls back to the shell's error state (honest — never a silently stale
   * cost figure next to the newly-persisted model).
   */
  onModelSelected(change: TaskModelChange): void {
    runInInjectionContext(this.injector, () =>
      applyTaskModelChange(
        change,
        (id, provider, model) => updateAiTaskConfig(id, provider, model),
        () => this.fetchAndApply(),
      ),
    ).subscribe((result) => {
      if (!result.ok) {
        this.hasFetchError.set(true);
        this.loading.set(false);
      }
    });
  }
}
