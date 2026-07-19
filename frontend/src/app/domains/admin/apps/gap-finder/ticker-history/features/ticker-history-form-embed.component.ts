/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ticker-history.aurora.yaml
 */
import { Component, input, linkedSignal, output } from '@angular/core';
import { form, FormField, maxLength, required, submit } from '@angular/forms/signals';
import { DatePicker, ValidationMessagePipe } from '@aurora';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmLabelImports } from '@spartan-ng/helm/label';
import { type GapFinderTickerHistory } from '@src/src/app/aurora.types';

@Component({
  selector: 'au-ticker-history-form-embed',
  imports: [
    FormField,
    TranslocoDirective,
    ValidationMessagePipe,
    HlmFieldImports,
    HlmInputImports,
    HlmLabelImports,
    DatePicker,
  ],
  providers: [provideTranslocoScope('gap-finder')],
  template: `
    <ng-container *transloco="let t; scope: 'gap-finder'">
      <form
        id="ticker-history-form-embed"
        class="grid grid-cols-1 gap-x-4 gap-y-5 md:grid-cols-12"
        novalidate
        (submit)="$event.preventDefault(); submit()"
      >
        <hlm-field class="col-span-12 md:col-span-4">
          <label
            hlmLabel
            for="ticker"
          >
            {{ t('gap-finder.ticker-history.Ticker') }}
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
        <hlm-field class="col-span-12 md:col-span-3">
          <label
            hlmLabel
            for="validFrom"
          >
            {{ t('gap-finder.ticker-history.ValidFrom') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <au-date-picker
            [triggerLabel]="t('SelectDate')"
            [formField]="signalForm.validFrom"
            inputId="validFrom"
          />
          @for (error of signalForm.validFrom().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-5">
          <label
            hlmLabel
            for="validTo"
          >
            {{ t('gap-finder.ticker-history.ValidTo') }}
          </label>
          <au-date-picker
            [triggerLabel]="t('SelectDate')"
            [formField]="signalForm.validTo"
            inputId="validTo"
          />
          @for (error of signalForm.validTo().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
      </form>
    </ng-container>
  `,
})
export class TickerHistoryFormEmbedComponent {
  // inputs
  readonly initial = input<GapFinderTickerHistory | null>(null);
  readonly mode = input.required<'new' | 'edit'>();
  readonly parentValue = input.required<string>();

  // outputs
  readonly save = output<GapFinderTickerHistory>();
  readonly cancel = output<void>();

  // form
  protected readonly model = linkedSignal<{
    id: string | null;
    ticker: string;
    validFrom: string | null;
    validTo: string | null;
  }>(() => {
    const init = this.initial();
    return {
      id: init?.id ?? null,
      ticker: init?.ticker ?? '',
      validFrom: init?.validFrom ?? null,
      validTo: init?.validTo ?? null,
    };
  });

  readonly signalForm = form(this.model, (path) => {
    required(path.ticker);
    maxLength(path.ticker, 16);
    required(path.validFrom);
  });

  submit(): void {
    // Signal Forms `submit()` marks every field touched and runs the action
    // only when the form is valid. The parent FK is injected here because it is
    // not part of the embedded form model.
    submit(this.signalForm, async () => {
      const payload = {
        ...this.model(),
        companyId: this.parentValue(),
      } as unknown as GapFinderTickerHistory;
      this.save.emit(payload);
    });
  }
}
