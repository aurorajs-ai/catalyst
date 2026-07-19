/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/watchlist-item.aurora.yaml
 */
import { Component, input, linkedSignal, output } from '@angular/core';
import { form, FormField, required, submit } from '@angular/forms/signals';
import {
  DatePicker,
  GridSelectElement,
  ValidationMessagePipe,
  type DataTableColumnDef,
} from '@aurora';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmLabelImports } from '@spartan-ng/helm/label';
import { HlmSelectImports } from '@spartan-ng/helm/select';
import { HlmTextareaImports } from '@spartan-ng/helm/textarea';
import {
  type GapFinderCompany,
  type GapFinderDecision,
  type GapFinderWatchlistItem,
} from '@src/src/app/aurora.types';

@Component({
  selector: 'au-watchlist-item-form',
  imports: [
    FormField,
    TranslocoDirective,
    ValidationMessagePipe,
    HlmFieldImports,
    HlmLabelImports,
    HlmTextareaImports,
    HlmSelectImports,
    DatePicker,
    GridSelectElement,
  ],
  providers: [provideTranslocoScope('gap-finder')],
  template: `
    <ng-container *transloco="let t; scope: 'gap-finder'">
      <form
        id="watchlist-item-form"
        class="grid grid-cols-1 gap-x-4 gap-y-5 md:grid-cols-12"
        novalidate
        (submit)="$event.preventDefault(); submit()"
      >
        <hlm-field class="col-span-12 md:col-span-12">
          <label
            hlmLabel
            for="companyId"
          >
            {{ t('gap-finder.watchlist-item.CompanyId') }}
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
            [dialogTitle]="t('gap-finder.watchlist-item.CompanyId')"
          />
          @for (error of signalForm.companyId().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-12">
          <label
            hlmLabel
            for="decisionId"
          >
            {{ t('gap-finder.watchlist-item.DecisionId') }}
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
            [dialogTitle]="t('gap-finder.watchlist-item.DecisionId')"
          />
          @for (error of signalForm.decisionId().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-3">
          <label
            hlmLabel
            for="status"
          >
            {{ t('gap-finder.watchlist-item.Status') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <hlm-select [formField]="signalForm.status">
            <hlm-select-trigger
              aria-required="true"
              class="w-full"
              buttonId="status"
            >
              <hlm-select-placeholder>{{ t('Select') }}</hlm-select-placeholder>
              <ng-template
                hlmSelectValueTemplate
                let-value
              >
                {{ t('gap-finder.watchlist-item.Status.' + value) }}
              </ng-template>
            </hlm-select-trigger>
            <hlm-select-content *hlmSelectPortal>
              <hlm-select-item value="WAITING">
                {{ t('gap-finder.watchlist-item.Status.WAITING') }}
              </hlm-select-item>
              <hlm-select-item value="ALERTED">
                {{ t('gap-finder.watchlist-item.Status.ALERTED') }}
              </hlm-select-item>
              <hlm-select-item value="CONVERTED">
                {{ t('gap-finder.watchlist-item.Status.CONVERTED') }}
              </hlm-select-item>
              <hlm-select-item value="ARCHIVED">
                {{ t('gap-finder.watchlist-item.Status.ARCHIVED') }}
              </hlm-select-item>
            </hlm-select-content>
          </hlm-select>
          @for (error of signalForm.status().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-3">
          <label
            hlmLabel
            for="nextEarnings"
          >
            {{ t('gap-finder.watchlist-item.NextEarnings') }}
          </label>
          <au-date-picker
            [triggerLabel]="t('SelectDate')"
            [formField]="signalForm.nextEarnings"
            inputId="nextEarnings"
          />
          @for (error of signalForm.nextEarnings().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-12">
          <label
            hlmLabel
            for="notes"
          >
            {{ t('gap-finder.watchlist-item.Notes') }}
          </label>
          <textarea
            id="notes"
            [formField]="signalForm.notes"
            hlmTextarea
          ></textarea>
          @for (error of signalForm.notes().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
      </form>
    </ng-container>
  `,
})
export class WatchlistItemFormComponent {
  // inputs
  readonly initial = input<GapFinderWatchlistItem | null>(null);
  readonly mode = input.required<'new' | 'edit'>();

  // outputs
  readonly save = output<GapFinderWatchlistItem>();
  readonly cancel = output<void>();
  readonly companyOptions = input<GapFinderCompany[]>([]);
  readonly companyColumns = input<DataTableColumnDef<GapFinderCompany>[]>([]);
  readonly decisionOptions = input<GapFinderDecision[]>([]);
  readonly decisionColumns = input<DataTableColumnDef<GapFinderDecision>[]>([]);

  // form
  protected readonly model = linkedSignal<{
    id: string | null;
    companyId: string | null;
    decisionId: string | null;
    status: string | null;
    nextEarnings: string | null;
    notes: string;
  }>(() => {
    const init = this.initial();
    return {
      id: init?.id ?? null,
      companyId: init?.companyId ?? null,
      decisionId: init?.decisionId ?? null,
      status: init?.status ?? null,
      nextEarnings: init?.nextEarnings ?? null,
      notes: init?.notes ?? '',
    };
  });

  readonly signalForm = form(this.model, (path) => {
    required(path.companyId);
    required(path.decisionId);
    required(path.status);
  });

  submit(): void {
    submit(this.signalForm, async () => {
      this.save.emit(this.model() as unknown as GapFinderWatchlistItem);
    });
  }
}
