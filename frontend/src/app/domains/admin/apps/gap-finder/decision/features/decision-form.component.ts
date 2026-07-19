/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/decision.aurora.yaml
 */
import { Component, input, linkedSignal, output } from '@angular/core';
import { form, FormField, maxLength, required, submit } from '@angular/forms/signals';
import { GridSelectElement, ValidationMessagePipe, type DataTableColumnDef } from '@aurora';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmLabelImports } from '@spartan-ng/helm/label';
import { HlmSelectImports } from '@spartan-ng/helm/select';
import { HlmTextareaImports } from '@spartan-ng/helm/textarea';
import {
  type GapFinderCompany,
  type GapFinderDecision,
  type GapFinderStudy,
} from '@src/src/app/aurora.types';

@Component({
  selector: 'au-decision-form',
  imports: [
    FormField,
    TranslocoDirective,
    ValidationMessagePipe,
    HlmFieldImports,
    HlmInputImports,
    HlmLabelImports,
    HlmTextareaImports,
    HlmSelectImports,
    GridSelectElement,
  ],
  providers: [provideTranslocoScope('gap-finder')],
  template: `
    <ng-container *transloco="let t; scope: 'gap-finder'">
      <form
        id="decision-form"
        class="grid grid-cols-1 gap-x-4 gap-y-5 md:grid-cols-12"
        novalidate
        (submit)="$event.preventDefault(); submit()"
      >
        <hlm-field class="col-span-12 md:col-span-12">
          <label
            hlmLabel
            for="studyId"
          >
            {{ t('gap-finder.decision.StudyId') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <aurora-grid-select-element
            aria-required="true"
            [inputId]="'studyId'"
            [formField]="signalForm.studyId"
            [options]="studyOptions()"
            [columns]="studyColumns()"
            [placeholder]="t('Select')"
            [dialogTitle]="t('gap-finder.decision.StudyId')"
          />
          @for (error of signalForm.studyId().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-12">
          <label
            hlmLabel
            for="companyId"
          >
            {{ t('gap-finder.decision.CompanyId') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <aurora-grid-select-element
            aria-required="true"
            [inputId]="'companyId'"
            [formField]="signalForm.companyId"
            [options]="companyOptions()"
            [columns]="companyColumns()"
            [placeholder]="t('Select')"
            [dialogTitle]="t('gap-finder.decision.CompanyId')"
          />
          @for (error of signalForm.companyId().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-3">
          <label
            hlmLabel
            for="outcome"
          >
            {{ t('gap-finder.decision.Outcome') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <hlm-select [formField]="signalForm.outcome">
            <hlm-select-trigger
              aria-required="true"
              class="w-full"
              buttonId="outcome"
            >
              <hlm-select-placeholder>{{ t('Select') }}</hlm-select-placeholder>
              <ng-template
                hlmSelectValueTemplate
                let-value
              >
                {{ t('gap-finder.decision.Outcome.' + value) }}
              </ng-template>
            </hlm-select-trigger>
            <hlm-select-content *hlmSelectPortal>
              <hlm-select-item value="DISCARD">
                {{ t('gap-finder.decision.Outcome.DISCARD') }}
              </hlm-select-item>
              <hlm-select-item value="WAIT">
                {{ t('gap-finder.decision.Outcome.WAIT') }}
              </hlm-select-item>
              <hlm-select-item value="ENTER">
                {{ t('gap-finder.decision.Outcome.ENTER') }}
              </hlm-select-item>
            </hlm-select-content>
          </hlm-select>
          @for (error of signalForm.outcome().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-12">
          <label
            hlmLabel
            for="comment"
          >
            {{ t('gap-finder.decision.Comment') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <textarea
            id="comment"
            aria-required="true"
            [formField]="signalForm.comment"
            hlmTextarea
          ></textarea>
          @for (error of signalForm.comment().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-4">
          <label
            hlmLabel
            for="discardCategory"
          >
            {{ t('gap-finder.decision.DiscardCategory') }}
          </label>
          <hlm-select [formField]="signalForm.discardCategory">
            <hlm-select-trigger
              class="w-full"
              buttonId="discardCategory"
            >
              <hlm-select-placeholder>{{ t('Select') }}</hlm-select-placeholder>
              <ng-template
                hlmSelectValueTemplate
                let-value
              >
                {{ t('gap-finder.decision.DiscardCategory.' + value) }}
              </ng-template>
            </hlm-select-trigger>
            <hlm-select-content *hlmSelectPortal>
              <hlm-select-item value="DEBT">
                {{ t('gap-finder.decision.DiscardCategory.DEBT') }}
              </hlm-select-item>
              <hlm-select-item value="MOAT">
                {{ t('gap-finder.decision.DiscardCategory.MOAT') }}
              </hlm-select-item>
              <hlm-select-item value="VALUATION">
                {{ t('gap-finder.decision.DiscardCategory.VALUATION') }}
              </hlm-select-item>
              <hlm-select-item value="COMPLEXITY">
                {{ t('gap-finder.decision.DiscardCategory.COMPLEXITY') }}
              </hlm-select-item>
              <hlm-select-item value="SECTOR">
                {{ t('gap-finder.decision.DiscardCategory.SECTOR') }}
              </hlm-select-item>
              <hlm-select-item value="OTHER">
                {{ t('gap-finder.decision.DiscardCategory.OTHER') }}
              </hlm-select-item>
            </hlm-select-content>
          </hlm-select>
          @for (error of signalForm.discardCategory().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-3">
          <label
            hlmLabel
            for="waitKind"
          >
            {{ t('gap-finder.decision.WaitKind') }}
          </label>
          <hlm-select [formField]="signalForm.waitKind">
            <hlm-select-trigger
              class="w-full"
              buttonId="waitKind"
            >
              <hlm-select-placeholder>{{ t('Select') }}</hlm-select-placeholder>
              <ng-template
                hlmSelectValueTemplate
                let-value
              >
                {{ t('gap-finder.decision.WaitKind.' + value) }}
              </ng-template>
            </hlm-select-trigger>
            <hlm-select-content *hlmSelectPortal>
              <hlm-select-item value="VALUATION">
                {{ t('gap-finder.decision.WaitKind.VALUATION') }}
              </hlm-select-item>
              <hlm-select-item value="TIMING">
                {{ t('gap-finder.decision.WaitKind.TIMING') }}
              </hlm-select-item>
            </hlm-select-content>
          </hlm-select>
          @for (error of signalForm.waitKind().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-4">
          <label
            hlmLabel
            for="interestPriceLow"
          >
            {{ t('gap-finder.decision.InterestPriceLow') }}
          </label>
          <input
            id="interestPriceLow"
            type="number"
            [formField]="signalForm.interestPriceLow"
            step="0.01"
            hlmInput
          />
          @for (error of signalForm.interestPriceLow().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-4">
          <label
            hlmLabel
            for="interestPriceHigh"
          >
            {{ t('gap-finder.decision.InterestPriceHigh') }}
          </label>
          <input
            id="interestPriceHigh"
            type="number"
            [formField]="signalForm.interestPriceHigh"
            step="0.01"
            hlmInput
          />
          @for (error of signalForm.interestPriceHigh().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-12">
          <label
            hlmLabel
            for="ownThesis"
          >
            {{ t('gap-finder.decision.OwnThesis') }}
          </label>
          <textarea
            id="ownThesis"
            [formField]="signalForm.ownThesis"
            hlmTextarea
          ></textarea>
          @for (error of signalForm.ownThesis().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-4">
          <label
            hlmLabel
            for="priceAtDecision"
          >
            {{ t('gap-finder.decision.PriceAtDecision') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <input
            id="priceAtDecision"
            aria-required="true"
            type="number"
            [formField]="signalForm.priceAtDecision"
            step="0.01"
            hlmInput
          />
          @for (error of signalForm.priceAtDecision().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-4">
          <label
            hlmLabel
            for="benchmarkSector"
          >
            {{ t('gap-finder.decision.BenchmarkSector') }}
          </label>
          <input
            id="benchmarkSector"
            [formField]="signalForm.benchmarkSector"
            hlmInput
          />
          @for (error of signalForm.benchmarkSector().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-4">
          <label
            hlmLabel
            for="benchmarkMarket"
          >
            {{ t('gap-finder.decision.BenchmarkMarket') }}
          </label>
          <input
            id="benchmarkMarket"
            [formField]="signalForm.benchmarkMarket"
            hlmInput
          />
          @for (error of signalForm.benchmarkMarket().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
      </form>
    </ng-container>
  `,
})
export class DecisionFormComponent {
  // inputs
  readonly initial = input<GapFinderDecision | null>(null);
  readonly mode = input.required<'new' | 'edit'>();

  // outputs
  readonly save = output<GapFinderDecision>();
  readonly cancel = output<void>();
  readonly studyOptions = input<GapFinderStudy[]>([]);
  readonly studyColumns = input<DataTableColumnDef<GapFinderStudy>[]>([]);
  readonly companyOptions = input<GapFinderCompany[]>([]);
  readonly companyColumns = input<DataTableColumnDef<GapFinderCompany>[]>([]);

  // form
  protected readonly model = linkedSignal<{
    id: string | null;
    studyId: string | null;
    companyId: string | null;
    outcome: string | null;
    comment: string;
    discardCategory: string | null;
    waitKind: string | null;
    interestPriceLow: number | null;
    interestPriceHigh: number | null;
    ownThesis: string;
    killCriteria: string | null;
    priceAtDecision: number | null;
    benchmarkSector: string;
    benchmarkMarket: string;
  }>(() => {
    const init = this.initial();
    return {
      id: init?.id ?? null,
      studyId: init?.studyId ?? null,
      companyId: init?.companyId ?? null,
      outcome: init?.outcome ?? null,
      comment: init?.comment ?? '',
      discardCategory: init?.discardCategory ?? null,
      waitKind: init?.waitKind ?? null,
      interestPriceLow: init?.interestPriceLow ?? null,
      interestPriceHigh: init?.interestPriceHigh ?? null,
      ownThesis: init?.ownThesis ?? '',
      killCriteria: init?.killCriteria ?? null,
      priceAtDecision: init?.priceAtDecision ?? null,
      benchmarkSector: init?.benchmarkSector ?? '',
      benchmarkMarket: init?.benchmarkMarket ?? '',
    };
  });

  readonly signalForm = form(this.model, (path) => {
    required(path.studyId);
    required(path.companyId);
    required(path.outcome);
    required(path.comment);
    required(path.priceAtDecision);
    maxLength(path.benchmarkSector, 16);
    maxLength(path.benchmarkMarket, 16);
  });

  submit(): void {
    submit(this.signalForm, async () => {
      this.save.emit(this.model() as unknown as GapFinderDecision);
    });
  }
}
