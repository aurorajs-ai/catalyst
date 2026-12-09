/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration/sap-pull-record.module.yaml
 */
import { Component, input, linkedSignal, output } from '@angular/core';
import { form, FormField, maxLength, required, submit } from '@angular/forms/signals';
import { DateTimePicker, ValidationMessagePipe } from '@aurora';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmSelectImports } from '@spartan-ng/helm/select';
import { HlmTextareaImports } from '@spartan-ng/helm/textarea';
import { type SapIntegrationSapPullRecord } from '@src/src/app/aurora.types';

@Component({
  selector: 'au-sap-pull-record-form',
  imports: [
    FormField,
    TranslocoDirective,
    ValidationMessagePipe,
    HlmFieldImports,
    HlmInputImports,
    HlmTextareaImports,
    HlmSelectImports,
    DateTimePicker,
  ],
  providers: [provideTranslocoScope('sap-integration')],
  template: `
    <ng-container *transloco="let t; scope: 'sap-integration'">
      <form
        id="sap-pull-record-form"
        class="grid grid-cols-1 gap-x-4 gap-y-5 md:grid-cols-12"
        novalidate
        (submit)="$event.preventDefault(); submit()"
      >
        <hlm-field class="col-span-12 md:col-span-6">
          <label hlmFieldLabel>
            {{ t('sap-integration.sap-pull-record.BusinessObjectCode') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <input
            id="businessObjectCode"
            aria-required="true"
            [formField]="signalForm.businessObjectCode"
            hlmInput
          />
          @for (error of signalForm.businessObjectCode().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-12">
          <label hlmFieldLabel>
            {{ t('sap-integration.sap-pull-record.SapKey') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <input
            id="sapKey"
            aria-required="true"
            [formField]="signalForm.sapKey"
            hlmInput
          />
          @for (error of signalForm.sapKey().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-3">
          <label hlmFieldLabel>
            {{ t('sap-integration.sap-pull-record.Status') }}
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
                {{ t('sap-integration.sap-pull-record.Status.' + value) }}
              </ng-template>
            </hlm-select-trigger>
            <hlm-select-content *hlmSelectPortal>
              <hlm-select-item value="PENDING">
                {{ t('sap-integration.sap-pull-record.Status.PENDING') }}
              </hlm-select-item>
              <hlm-select-item value="PROCESSED">
                {{ t('sap-integration.sap-pull-record.Status.PROCESSED') }}
              </hlm-select-item>
              <hlm-select-item value="FAILED">
                {{ t('sap-integration.sap-pull-record.Status.FAILED') }}
              </hlm-select-item>
            </hlm-select-content>
          </hlm-select>
          @for (error of signalForm.status().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-4">
          <label hlmFieldLabel>
            {{ t('sap-integration.sap-pull-record.Attempts') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <input
            id="attempts"
            aria-required="true"
            type="number"
            [formField]="signalForm.attempts"
            step="1"
            hlmInput
          />
          @for (error of signalForm.attempts().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-12">
          <label hlmFieldLabel>
            {{ t('sap-integration.sap-pull-record.ErrorMessage') }}
          </label>
          <textarea
            id="errorMessage"
            [formField]="signalForm.errorMessage"
            hlmTextarea
          ></textarea>
          @for (error of signalForm.errorMessage().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-12">
          <label hlmFieldLabel>
            {{ t('sap-integration.sap-pull-record.ProcessedAt') }}
          </label>
          <au-datetime-picker
            [formField]="signalForm.processedAt"
            inputId="processedAt"
          />
          @for (error of signalForm.processedAt().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
      </form>
    </ng-container>
  `,
})
export class SapPullRecordFormComponent {
  // inputs
  readonly initial = input<SapIntegrationSapPullRecord | null>(null);
  readonly mode = input.required<'new' | 'edit'>();
  // createOnly (add-create-only-property-semantics): distinct from `mode`,
  // which stays the ROUTE/presentation mode — it drives the verb and title
  // upstream (view-frame.eta, the detail shell's breadcrumb) and is
  // untouched by this input. `transportMode`, when bound, is the mode this
  // save actually travels as. The two diverge on an embedded-i18n
  // aggregate's "create the first translation of an EXISTING row" route
  // (`new/:id/:langId`): the route mode is 'new', but the row already
  // exists, so the save goes out as an update. Optional and always
  // declared (like `mode`) — falls back to `mode()` wherever the caller has
  // nothing different to report, which is every non-i18n or table-strategy
  // caller.
  readonly transportMode = input<'new' | 'edit'>();

  // outputs
  readonly save = output<SapIntegrationSapPullRecord>();
  readonly cancel = output<void>();

  // form
  protected readonly model = linkedSignal<{
    id: string | null;
    businessObjectCode: string;
    sapKey: string;
    payload: string | null;
    status: string | null;
    attempts: number | null;
    errorMessage: string;
    processedAt: string | null;
  }>(() => {
    const init = this.initial();
    return {
      id: init?.id ?? null,
      businessObjectCode: init?.businessObjectCode ?? '',
      sapKey: init?.sapKey ?? '',
      payload: init?.payload ?? null,
      status: init?.status ?? null,
      attempts: init?.attempts ?? 0,
      errorMessage: init?.errorMessage ?? '',
      processedAt: init?.processedAt ?? null,
    };
  });

  readonly signalForm = form(this.model, (path) => {
    required(path.businessObjectCode);
    maxLength(path.businessObjectCode, 64);
    required(path.sapKey);
    maxLength(path.sapKey, 255);
    required(path.payload);
    required(path.status);
    required(path.attempts);
  });

  submit(): void {
    submit(this.signalForm, async () => {
      this.save.emit(this.model() as unknown as SapIntegrationSapPullRecord);
    });
  }
}
