/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/investment-idea.aurora.yaml
 */
import { Component, input, linkedSignal, output } from '@angular/core';
import { form, FormField, maxLength, required, submit } from '@angular/forms/signals';
import { DateTimePicker, ValidationMessagePipe } from '@aurora';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmLabelImports } from '@spartan-ng/helm/label';
import { HlmSelectImports } from '@spartan-ng/helm/select';
import { HlmSwitchImports } from '@spartan-ng/helm/switch';
import { HlmTextareaImports } from '@spartan-ng/helm/textarea';
import { type GapFinderInvestmentIdea } from '@src/src/app/aurora.types';

@Component({
  selector: 'au-investment-idea-form',
  imports: [
    FormField,
    TranslocoDirective,
    ValidationMessagePipe,
    HlmFieldImports,
    HlmInputImports,
    HlmLabelImports,
    HlmTextareaImports,
    HlmSwitchImports,
    HlmSelectImports,
    DateTimePicker,
  ],
  providers: [provideTranslocoScope('gap-finder')],
  template: `
    <ng-container *transloco="let t; scope: 'gap-finder'">
      <form
        id="investment-idea-form"
        class="grid grid-cols-1 gap-x-4 gap-y-5 md:grid-cols-12"
        novalidate
        (submit)="$event.preventDefault(); submit()"
      >
        <hlm-field class="col-span-12 md:col-span-4">
          <label
            hlmLabel
            for="ticker"
          >
            {{ t('gap-finder.investment-idea.Ticker') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <input
            id="ticker"
            aria-required="true"
            [formField]="signalForm.ticker"
            hlmInput
          />
          @for (error of signalForm.ticker().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-6">
          <label
            hlmLabel
            for="source"
          >
            {{ t('gap-finder.investment-idea.Source') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <input
            id="source"
            aria-required="true"
            [formField]="signalForm.source"
            hlmInput
          />
          @for (error of signalForm.source().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-12">
          <label
            hlmLabel
            for="investor"
          >
            {{ t('gap-finder.investment-idea.Investor') }}
          </label>
          <input
            id="investor"
            [formField]="signalForm.investor"
            hlmInput
          />
          @for (error of signalForm.investor().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-3">
          <label
            hlmLabel
            for="action"
          >
            {{ t('gap-finder.investment-idea.Action') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <hlm-select [formField]="signalForm.action">
            <hlm-select-trigger
              aria-required="true"
              class="w-full"
              buttonId="action"
            >
              <hlm-select-placeholder>{{ t('Select') }}</hlm-select-placeholder>
              <ng-template
                hlmSelectValueTemplate
                let-value
              >
                {{ t('gap-finder.investment-idea.Action.' + value) }}
              </ng-template>
            </hlm-select-trigger>
            <hlm-select-content *hlmSelectPortal>
              <hlm-select-item value="NEW_BUY">
                {{ t('gap-finder.investment-idea.Action.NEW_BUY') }}
              </hlm-select-item>
              <hlm-select-item value="ADD">
                {{ t('gap-finder.investment-idea.Action.ADD') }}
              </hlm-select-item>
              <hlm-select-item value="TRIM">
                {{ t('gap-finder.investment-idea.Action.TRIM') }}
              </hlm-select-item>
              <hlm-select-item value="EXIT">
                {{ t('gap-finder.investment-idea.Action.EXIT') }}
              </hlm-select-item>
            </hlm-select-content>
          </hlm-select>
          @for (error of signalForm.action().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-3">
          <label
            hlmLabel
            for="capturedAt"
          >
            {{ t('gap-finder.investment-idea.CapturedAt') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <au-datetime-picker
            [triggerLabel]="t('SelectDate')"
            [formField]="signalForm.capturedAt"
            inputId="capturedAt"
          />
          @for (error of signalForm.capturedAt().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 pt-9 md:col-span-3">
          <label
            class="flex items-center"
            hlmLabel
            for="isStudied"
          >
            <hlm-switch
              class="mr-2"
              [formField]="signalForm.isStudied"
              inputId="isStudied"
            />
            {{ t('gap-finder.investment-idea.IsStudied') }}
          </label>
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-3">
          <label
            hlmLabel
            for="discardCategory"
          >
            {{ t('gap-finder.investment-idea.DiscardCategory') }}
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
                {{ t('gap-finder.investment-idea.DiscardCategory.' + value) }}
              </ng-template>
            </hlm-select-trigger>
            <hlm-select-content *hlmSelectPortal>
              <hlm-select-item value="TOO_EXPENSIVE">
                {{ t('gap-finder.investment-idea.DiscardCategory.TOO_EXPENSIVE') }}
              </hlm-select-item>
              <hlm-select-item value="DONT_UNDERSTAND_BUSINESS">
                {{ t('gap-finder.investment-idea.DiscardCategory.DONT_UNDERSTAND_BUSINESS') }}
              </hlm-select-item>
              <hlm-select-item value="WEAK_MOAT">
                {{ t('gap-finder.investment-idea.DiscardCategory.WEAK_MOAT') }}
              </hlm-select-item>
              <hlm-select-item value="EXCESSIVE_DEBT">
                {{ t('gap-finder.investment-idea.DiscardCategory.EXCESSIVE_DEBT') }}
              </hlm-select-item>
              <hlm-select-item value="MACRO_TIMING">
                {{ t('gap-finder.investment-idea.DiscardCategory.MACRO_TIMING') }}
              </hlm-select-item>
            </hlm-select-content>
          </hlm-select>
          @for (error of signalForm.discardCategory().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-12">
          <label
            hlmLabel
            for="discardComment"
          >
            {{ t('gap-finder.investment-idea.DiscardComment') }}
          </label>
          <textarea
            id="discardComment"
            [formField]="signalForm.discardComment"
            hlmTextarea
          ></textarea>
          @for (error of signalForm.discardComment().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-12">
          <label
            hlmLabel
            for="discardedAt"
          >
            {{ t('gap-finder.investment-idea.DiscardedAt') }}
          </label>
          <au-datetime-picker
            [triggerLabel]="t('SelectDate')"
            [formField]="signalForm.discardedAt"
            inputId="discardedAt"
          />
          @for (error of signalForm.discardedAt().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
      </form>
    </ng-container>
  `,
})
export class InvestmentIdeaFormComponent {
  // inputs
  readonly initial = input<GapFinderInvestmentIdea | null>(null);
  readonly mode = input.required<'new' | 'edit'>();

  // outputs
  readonly save = output<GapFinderInvestmentIdea>();
  readonly cancel = output<void>();

  // form
  protected readonly model = linkedSignal<{
    id: string | null;
    ticker: string;
    source: string;
    investor: string;
    action: string | null;
    capturedAt: string | null;
    raw: string | null;
    isStudied: boolean;
    discardCategory: string | null;
    discardComment: string;
    discardedAt: string | null;
  }>(() => {
    const init = this.initial();
    return {
      id: init?.id ?? null,
      ticker: init?.ticker ?? '',
      source: init?.source ?? '',
      investor: init?.investor ?? '',
      action: init?.action ?? null,
      capturedAt: init?.capturedAt ?? null,
      raw: init?.raw ?? null,
      isStudied: init?.isStudied ?? false,
      discardCategory: init?.discardCategory ?? null,
      discardComment: init?.discardComment ?? '',
      discardedAt: init?.discardedAt ?? null,
    };
  });

  readonly signalForm = form(this.model, (path) => {
    required(path.ticker);
    maxLength(path.ticker, 16);
    required(path.source);
    maxLength(path.source, 64);
    maxLength(path.investor, 128);
    required(path.action);
    required(path.capturedAt);
  });

  submit(): void {
    submit(this.signalForm, async () => {
      this.save.emit(this.model() as unknown as GapFinderInvestmentIdea);
    });
  }
}
