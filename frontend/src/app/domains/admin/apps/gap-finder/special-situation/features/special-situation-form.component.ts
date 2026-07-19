/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/special-situation.aurora.yaml
 */
import { Component, input, linkedSignal, output } from '@angular/core';
import { form, FormField, maxLength, required, submit } from '@angular/forms/signals';
import {
  DatePicker,
  GridSelectElement,
  ValidationMessagePipe,
  type DataTableColumnDef,
} from '@aurora';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmLabelImports } from '@spartan-ng/helm/label';
import { HlmSelectImports } from '@spartan-ng/helm/select';
import { HlmTextareaImports } from '@spartan-ng/helm/textarea';
import { type GapFinderCompany, type GapFinderSpecialSituation } from '@src/src/app/aurora.types';

@Component({
  selector: 'au-special-situation-form',
  imports: [
    FormField,
    TranslocoDirective,
    ValidationMessagePipe,
    HlmFieldImports,
    HlmInputImports,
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
        id="special-situation-form"
        class="grid grid-cols-1 gap-x-4 gap-y-5 md:grid-cols-12"
        novalidate
        (submit)="$event.preventDefault(); submit()"
      >
        <hlm-field class="col-span-12 md:col-span-12">
          <label
            hlmLabel
            for="companyId"
          >
            {{ t('gap-finder.special-situation.CompanyId') }}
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
            [dialogTitle]="t('gap-finder.special-situation.CompanyId')"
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
            for="type"
          >
            {{ t('gap-finder.special-situation.Type') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <hlm-select [formField]="signalForm.type">
            <hlm-select-trigger
              aria-required="true"
              class="w-full"
              buttonId="type"
            >
              <hlm-select-placeholder>{{ t('Select') }}</hlm-select-placeholder>
              <ng-template
                hlmSelectValueTemplate
                let-value
              >
                {{ t('gap-finder.special-situation.Type.' + value) }}
              </ng-template>
            </hlm-select-trigger>
            <hlm-select-content *hlmSelectPortal>
              <hlm-select-item value="SPINOFF">
                {{ t('gap-finder.special-situation.Type.SPINOFF') }}
              </hlm-select-item>
              <hlm-select-item value="DIVESTITURE">
                {{ t('gap-finder.special-situation.Type.DIVESTITURE') }}
              </hlm-select-item>
              <hlm-select-item value="RESTRUCTURING">
                {{ t('gap-finder.special-situation.Type.RESTRUCTURING') }}
              </hlm-select-item>
              <hlm-select-item value="ACTIVIST_13D">
                {{ t('gap-finder.special-situation.Type.ACTIVIST_13D') }}
              </hlm-select-item>
            </hlm-select-content>
          </hlm-select>
          @for (error of signalForm.type().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-3">
          <label
            hlmLabel
            for="detectedDate"
          >
            {{ t('gap-finder.special-situation.DetectedDate') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <au-date-picker
            [triggerLabel]="t('SelectDate')"
            [formField]="signalForm.detectedDate"
            inputId="detectedDate"
          />
          @for (error of signalForm.detectedDate().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-3">
          <label
            hlmLabel
            for="eventDate"
          >
            {{ t('gap-finder.special-situation.EventDate') }}
          </label>
          <au-date-picker
            [triggerLabel]="t('SelectDate')"
            [formField]="signalForm.eventDate"
            inputId="eventDate"
          />
          @for (error of signalForm.eventDate().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-12">
          <label
            hlmLabel
            for="sourceUrl"
          >
            {{ t('gap-finder.special-situation.SourceUrl') }}
          </label>
          <input
            id="sourceUrl"
            [formField]="signalForm.sourceUrl"
            hlmInput
          />
          @for (error of signalForm.sourceUrl().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-12">
          <label
            hlmLabel
            for="summary"
          >
            {{ t('gap-finder.special-situation.Summary') }}
          </label>
          <textarea
            id="summary"
            [formField]="signalForm.summary"
            hlmTextarea
          ></textarea>
          @for (error of signalForm.summary().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-12">
          <label
            hlmLabel
            for="status"
          >
            {{ t('gap-finder.special-situation.Status') }}
          </label>
          <input
            id="status"
            [formField]="signalForm.status"
            hlmInput
          />
          @for (error of signalForm.status().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
      </form>
    </ng-container>
  `,
})
export class SpecialSituationFormComponent {
  // inputs
  readonly initial = input<GapFinderSpecialSituation | null>(null);
  readonly mode = input.required<'new' | 'edit'>();

  // outputs
  readonly save = output<GapFinderSpecialSituation>();
  readonly cancel = output<void>();
  readonly companyOptions = input<GapFinderCompany[]>([]);
  readonly companyColumns = input<DataTableColumnDef<GapFinderCompany>[]>([]);

  // form
  protected readonly model = linkedSignal<{
    id: string | null;
    companyId: string | null;
    type: string | null;
    detectedDate: string | null;
    eventDate: string | null;
    sourceUrl: string;
    summary: string;
    status: string;
  }>(() => {
    const init = this.initial();
    return {
      id: init?.id ?? null,
      companyId: init?.companyId ?? null,
      type: init?.type ?? null,
      detectedDate: init?.detectedDate ?? null,
      eventDate: init?.eventDate ?? null,
      sourceUrl: init?.sourceUrl ?? '',
      summary: init?.summary ?? '',
      status: init?.status ?? '',
    };
  });

  readonly signalForm = form(this.model, (path) => {
    required(path.companyId);
    required(path.type);
    required(path.detectedDate);
    maxLength(path.sourceUrl, 2046);
    maxLength(path.status, 64);
  });

  submit(): void {
    submit(this.signalForm, async () => {
      this.save.emit(this.model() as unknown as GapFinderSpecialSituation);
    });
  }
}
