/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/decision-review.aurora.yaml
 */
import { Component, input, linkedSignal, output } from '@angular/core';
import { form, FormField, required, submit } from '@angular/forms/signals';
import {
  DateTimePicker,
  GridSelectElement,
  ValidationMessagePipe,
  type DataTableColumnDef,
} from '@aurora';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmLabelImports } from '@spartan-ng/helm/label';
import { HlmSwitchImports } from '@spartan-ng/helm/switch';
import { type GapFinderDecision, type GapFinderDecisionReview } from '@src/src/app/aurora.types';

@Component({
  selector: 'au-decision-review-form',
  imports: [
    FormField,
    TranslocoDirective,
    ValidationMessagePipe,
    HlmFieldImports,
    HlmInputImports,
    HlmLabelImports,
    HlmSwitchImports,
    DateTimePicker,
    GridSelectElement,
  ],
  providers: [provideTranslocoScope('gap-finder')],
  template: `
    <ng-container *transloco="let t; scope: 'gap-finder'">
      <form
        id="decision-review-form"
        class="grid grid-cols-1 gap-x-4 gap-y-5 md:grid-cols-12"
        novalidate
        (submit)="$event.preventDefault(); submit()"
      >
        <hlm-field class="col-span-12 md:col-span-12">
          <label
            hlmLabel
            for="decisionId"
          >
            {{ t('gap-finder.decision-review.DecisionId') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <aurora-grid-select-element
            aria-required="true"
            [inputId]="'decisionId'"
            [formField]="signalForm.decisionId"
            [options]="decisionOptions()"
            [columns]="decisionColumns()"
            [placeholder]="t('Select')"
            [dialogTitle]="t('gap-finder.decision-review.DecisionId')"
          />
          @for (error of signalForm.decisionId().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-4">
          <label
            hlmLabel
            for="horizonMonths"
          >
            {{ t('gap-finder.decision-review.HorizonMonths') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <input
            id="horizonMonths"
            aria-required="true"
            type="number"
            [formField]="signalForm.horizonMonths"
            step="1"
            hlmInput
          />
          @for (error of signalForm.horizonMonths().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-4">
          <label
            hlmLabel
            for="assetReturnPct"
          >
            {{ t('gap-finder.decision-review.AssetReturnPct') }}
          </label>
          <input
            id="assetReturnPct"
            type="number"
            [formField]="signalForm.assetReturnPct"
            step="0.01"
            hlmInput
          />
          @for (error of signalForm.assetReturnPct().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-4">
          <label
            hlmLabel
            for="sectorReturnPct"
          >
            {{ t('gap-finder.decision-review.SectorReturnPct') }}
          </label>
          <input
            id="sectorReturnPct"
            type="number"
            [formField]="signalForm.sectorReturnPct"
            step="0.01"
            hlmInput
          />
          @for (error of signalForm.sectorReturnPct().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-4">
          <label
            hlmLabel
            for="marketReturnPct"
          >
            {{ t('gap-finder.decision-review.MarketReturnPct') }}
          </label>
          <input
            id="marketReturnPct"
            type="number"
            [formField]="signalForm.marketReturnPct"
            step="0.01"
            hlmInput
          />
          @for (error of signalForm.marketReturnPct().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-4">
          <label
            hlmLabel
            for="alphaVsSectorPct"
          >
            {{ t('gap-finder.decision-review.AlphaVsSectorPct') }}
          </label>
          <input
            id="alphaVsSectorPct"
            type="number"
            [formField]="signalForm.alphaVsSectorPct"
            step="0.01"
            hlmInput
          />
          @for (error of signalForm.alphaVsSectorPct().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-4">
          <label
            hlmLabel
            for="alphaVsMarketPct"
          >
            {{ t('gap-finder.decision-review.AlphaVsMarketPct') }}
          </label>
          <input
            id="alphaVsMarketPct"
            type="number"
            [formField]="signalForm.alphaVsMarketPct"
            step="0.01"
            hlmInput
          />
          @for (error of signalForm.alphaVsMarketPct().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 pt-9 md:col-span-3">
          <label
            class="flex items-center"
            hlmLabel
            for="rangeReached"
          >
            <hlm-switch
              class="mr-2"
              [formField]="signalForm.rangeReached"
              inputId="rangeReached"
            />
            {{ t('gap-finder.decision-review.RangeReached') }}
          </label>
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-9">
          <label
            hlmLabel
            for="computedAt"
          >
            {{ t('gap-finder.decision-review.ComputedAt') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <au-datetime-picker
            [triggerLabel]="t('SelectDate')"
            [formField]="signalForm.computedAt"
            inputId="computedAt"
          />
          @for (error of signalForm.computedAt().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
      </form>
    </ng-container>
  `,
})
export class DecisionReviewFormComponent {
  // inputs
  readonly initial = input<GapFinderDecisionReview | null>(null);
  readonly mode = input.required<'new' | 'edit'>();

  // outputs
  readonly save = output<GapFinderDecisionReview>();
  readonly cancel = output<void>();
  readonly decisionOptions = input<GapFinderDecision[]>([]);
  readonly decisionColumns = input<DataTableColumnDef<GapFinderDecision>[]>([]);

  // form
  protected readonly model = linkedSignal<{
    id: string | null;
    decisionId: string | null;
    horizonMonths: number | null;
    assetReturnPct: number | null;
    sectorReturnPct: number | null;
    marketReturnPct: number | null;
    alphaVsSectorPct: number | null;
    alphaVsMarketPct: number | null;
    rangeReached: boolean;
    computedAt: string | null;
  }>(() => {
    const init = this.initial();
    return {
      id: init?.id ?? null,
      decisionId: init?.decisionId ?? null,
      horizonMonths: init?.horizonMonths ?? null,
      assetReturnPct: init?.assetReturnPct ?? null,
      sectorReturnPct: init?.sectorReturnPct ?? null,
      marketReturnPct: init?.marketReturnPct ?? null,
      alphaVsSectorPct: init?.alphaVsSectorPct ?? null,
      alphaVsMarketPct: init?.alphaVsMarketPct ?? null,
      rangeReached: init?.rangeReached ?? false,
      computedAt: init?.computedAt ?? null,
    };
  });

  readonly signalForm = form(this.model, (path) => {
    required(path.decisionId);
    required(path.horizonMonths);
    required(path.computedAt);
  });

  submit(): void {
    submit(this.signalForm, async () => {
      this.save.emit(this.model() as unknown as GapFinderDecisionReview);
    });
  }
}
