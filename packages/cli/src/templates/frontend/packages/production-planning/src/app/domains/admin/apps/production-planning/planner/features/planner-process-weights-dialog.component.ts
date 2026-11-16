import { Component, computed, inject } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideCircleAlert, lucideScale } from '@ng-icons/lucide';
import { injectBrnDialogContext } from '@spartan-ng/brain/dialog';
import { HlmAlertImports } from '@spartan-ng/helm/alert';
import { HlmDialogImports } from '@spartan-ng/helm/dialog';
import { HlmSpinnerImports } from '@spartan-ng/helm/spinner';
import { Apollo } from 'apollo-angular';
import { map } from 'rxjs';
import { kilogramsLabel } from '../../shared';
import {
  aggregateWeightByProcess,
  type PositionEventWeightRow,
} from '../data-access/planner-process-weights.derive';
import { getPositionEventWeightsQuery } from '../data-access/planner.graphql';

/** Context handed to `HlmDialogService.open(PlannerProcessWeightsDialog, { context })`. */
export interface PlannerProcessWeightsDialogContext {
  positionId: string;
  positionCode: string | null;
  productName: string | null;
}

/**
 * Kilograms that went through each process of ONE position. Events are fetched when the dialog
 * opens (never in the board load) and aggregated by `aggregateWeightByProcess`.
 */
@Component({
  selector: 'production-planning-planner-process-weights-dialog',
  providers: [
    provideTranslocoScope('production-planning'),
    provideIcons({ lucideCircleAlert, lucideScale }),
  ],
  imports: [TranslocoDirective, NgIcon, HlmAlertImports, HlmDialogImports, HlmSpinnerImports],
  host: { class: 'block min-w-0' },
  template: `
    <div
      *transloco="let t; scope: 'production-planning'"
      class="grid grid-cols-1 gap-4"
    >
      <div hlmDialogHeader>
        <h3
          class="flex items-center gap-2 text-lg font-semibold"
          hlmDialogTitle
        >
          <ng-icon
            name="lucideScale"
            aria-hidden="true"
          />
          {{
            t('production-planning.planner.ProcessWeightsTitle', {
              code: context.positionCode ?? '',
            })
          }}
        </h3>
        <p hlmDialogDescription>
          @if (context.productName) {
            {{ context.productName }} ·
          }
          {{ t('production-planning.planner.ProcessWeightsDescription') }}
        </p>
      </div>

      @if (weights.isLoading()) {
        <div
          role="status"
          class="text-muted-foreground flex items-center justify-center gap-2 py-8 text-sm"
        >
          <hlm-spinner class="text-sm" />
          {{ t('production-planning.planner.ProcessWeightsLoading') }}
        </div>
      } @else if (weights.error()) {
        <div
          variant="destructive"
          hlmAlert
        >
          <ng-icon
            name="lucideCircleAlert"
            aria-hidden="true"
          />
          <h4 hlmAlertTitle>{{ t('production-planning.planner.ProcessWeightsError') }}</h4>
        </div>
      } @else if (rows().length === 0) {
        <p class="text-muted-foreground py-8 text-center text-sm">
          {{ t('production-planning.planner.ProcessWeightsEmpty') }}
        </p>
      } @else {
        <ul class="divide-y rounded-lg border">
          @for (row of rows(); track row.processId) {
            <li class="flex items-center justify-between gap-4 px-4 py-3 text-sm">
              <span class="min-w-0 truncate font-medium">
                {{ row.name ?? t('production-planning.planner.ProcessWeightsDeletedProcess') }}
              </span>
              <span class="shrink-0 font-semibold tabular-nums">
                {{ row.label }}
              </span>
            </li>
          }
        </ul>
      }
    </div>
  `,
})
export class PlannerProcessWeightsDialog {
  protected readonly context = injectBrnDialogContext<PlannerProcessWeightsDialogContext>();
  private readonly apollo = inject(Apollo);

  // rxResource starts loading as soon as the dialog is created, i.e. when it is opened (lazy)
  protected readonly weights = rxResource<PositionEventWeightRow[], string>({
    params: () => this.context.positionId,
    // queryGet is not used: under errorPolicy 'all' it maps an errored result to [] and hides the failure
    stream: ({ params: positionId }) =>
      this.apollo
        .query<{ objects: PositionEventWeightRow[] }>({
          query: getPositionEventWeightsQuery,
          variables: {
            query: { where: { productionOrderPositionId: { eq: positionId } } },
            // the server eager-loads ONLY the relations declared here
            constraint: { relations: { process: true } },
          },
        })
        .pipe(
          map((result) => {
            if (result.error) throw result.error;
            return result.data?.objects ?? [];
          }),
        ),
    defaultValue: [],
  });

  protected readonly rows = computed(() =>
    aggregateWeightByProcess(this.weights.value()).map((row) => ({
      ...row,
      label: kilogramsLabel(row.weightGrams),
    })),
  );
}
