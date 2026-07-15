/**
 * Dumb presentational component: "Runs del pipeline" (design D8) — short list of stuck study-runs
 * plus the recent-failures stat. Read-only, over today's real data (design D5 pipeline block).
 * `nowMs`/`recentFailures`/`stuckRuns`/`isClean` are `input.required` — `isClean` is computed by
 * the PAGE via `derivePipelineIsClean` (design D8: pages own strings/derives, children are dumb
 * renderers — judgment-day fix F7: this card used to re-implement the same predicate inline).
 * Relative-age/error-truncation derives still run in `computed()` here from the pure functions in
 * `health.derive.ts` (which already carry their own unit tests).
 */
import { Component, computed, input } from '@angular/core';
import { HlmBadgeImports } from '@spartan-ng/helm/badge';
import type { RecentFailures, StuckStudyRun } from '../../data-access/system-health.graphql';
import { deriveRelativeAgeEs, truncateError } from './health.derive';

export interface StuckRunRowVm {
  id: string;
  ticker: string;
  status: string;
  currentStep: string | null;
  relativeAge: string;
}

@Component({
  selector: 'au-stuck-runs-card',
  imports: [HlmBadgeImports],
  template: `
    @if (isClean()) {
      <p
        data-testid="pipeline-clean"
        class="text-success text-sm font-medium"
      >
        {{ cleanLabel() }}
      </p>
    } @else {
      @if (stuckRuns().length > 0) {
        <ul class="space-y-2">
          @for (row of rows(); track row.id) {
            <li
              data-testid="stuck-run-row"
              class="flex items-center justify-between gap-2 text-sm"
            >
              <span class="flex items-center gap-2">
                <span class="font-mono font-medium">{{ row.ticker }}</span>
                <span class="text-muted-foreground">
                  {{ row.status }}
                  @if (row.currentStep) {
                    /{{ row.currentStep }}
                  }
                </span>
              </span>
              <span class="flex items-center gap-2">
                <span class="text-muted-foreground text-xs">{{ row.relativeAge }}</span>
                <span
                  class="bg-warning/10 text-warning dark:bg-warning/20 border-transparent"
                  hlmBadge
                >
                  {{ stuckLabel() }}
                </span>
              </span>
            </li>
          }
        </ul>
      }
      @if (recentFailures().count > 0) {
        <p
          data-testid="recent-failures"
          class="text-muted-foreground mt-3 text-xs"
        >
          {{ recentFailuresLabel() }}: {{ recentFailures().count }}
          @if (truncatedLastError(); as err) {
            — {{ lastErrorLabel() }}: {{ err }}
          }
        </p>
      }
    }
    <p class="text-muted-foreground mt-3 text-xs italic">{{ gateFailureScopeNote() }}</p>
  `,
})
export class StuckRunsCard {
  readonly stuckRuns = input.required<StuckStudyRun[]>();
  readonly recentFailures = input.required<RecentFailures>();
  readonly nowMs = input.required<number>();
  /** Computed by the page via `derivePipelineIsClean` (design D8, judgment-day fix F7). */
  readonly isClean = input.required<boolean>();

  readonly cleanLabel = input('Pipeline limpio');
  readonly stuckLabel = input('colgado — el janitor lo pasará a FAILED');
  readonly recentFailuresLabel = input('Fallos recientes (7 días)');
  readonly lastErrorLabel = input('Último error');
  readonly gateFailureScopeNote = input(
    'Los fallos de gate (ticker desconocido, fuente caída al lanzar) no crean run y no se cuentan aquí.',
  );

  protected readonly rows = computed<StuckRunRowVm[]>(() =>
    this.stuckRuns().map((run) => ({
      id: run.id,
      ticker: run.ticker,
      status: run.status,
      currentStep: run.currentStep,
      relativeAge: deriveRelativeAgeEs(run.updatedAt, this.nowMs()),
    })),
  );

  protected readonly truncatedLastError = computed(() =>
    truncateError(this.recentFailures().lastError),
  );
}
