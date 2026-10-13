/**
 * @aurora-catalyst-generated
 * @source cliter/reporting/report.aurora.yaml
 */
import { Component, input, linkedSignal, output } from '@angular/core';
import { form, FormField, maxLength, required, submit } from '@angular/forms/signals';
import { DateTimePicker, ValidationMessagePipe } from '@aurora';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmSwitchImports } from '@spartan-ng/helm/switch';
import { HlmTextareaImports } from '@spartan-ng/helm/textarea';
import { type ReportingReport } from '@src/src/app/aurora.types';

@Component({
  selector: 'au-report-form',
  imports: [
    FormField,
    TranslocoDirective,
    ValidationMessagePipe,
    HlmFieldImports,
    HlmInputImports,
    HlmTextareaImports,
    HlmSwitchImports,
    DateTimePicker,
  ],
  providers: [provideTranslocoScope('reporting')],
  template: `
    <ng-container *transloco="let t; scope: 'reporting'">
      <form
        id="report-form"
        class="grid grid-cols-1 gap-x-4 gap-y-5 md:grid-cols-12"
        novalidate
        (submit)="$event.preventDefault(); submit()"
      >
        <hlm-field class="col-span-12 md:col-span-12">
          <label hlmFieldLabel>
            {{ t('reporting.report.DefinitionKey') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <input
            id="definitionKey"
            aria-required="true"
            [formField]="signalForm.definitionKey"
            hlmInput
          />
          @for (error of signalForm.definitionKey().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-12">
          <label hlmFieldLabel>
            {{ t('reporting.report.Name') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <input
            id="name"
            aria-required="true"
            [formField]="signalForm.name"
            hlmInput
          />
          @for (error of signalForm.name().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-12">
          <label hlmFieldLabel>
            {{ t('reporting.report.Description') }}
          </label>
          <textarea
            id="description"
            [formField]="signalForm.description"
            hlmTextarea
          ></textarea>
          @for (error of signalForm.description().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-6">
          <label hlmFieldLabel>
            {{ t('reporting.report.Owner') }}
          </label>
          <input
            id="owner"
            [formField]="signalForm.owner"
            hlmInput
          />
          @for (error of signalForm.owner().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-6">
          <label hlmFieldLabel>
            {{ t('reporting.report.UpdateFrequency') }}
          </label>
          <input
            id="updateFrequency"
            [formField]="signalForm.updateFrequency"
            hlmInput
          />
          @for (error of signalForm.updateFrequency().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 pt-9 md:col-span-6">
          <!-- No 'for' on the label: hlm-switch registers the BrnLabelable that BrnLabel
               reads for [attr.for], and the label also wraps the switch so BrnSwitch finds
               it via closest(label). A static 'for' would WIN over that binding and could
               then disagree with the id the switch really renders. -->
          <!-- has-data-checked:bg-transparent cancels the tint that HlmFieldLabel paints
               when a checkable control inside it is on. Spartan means that as a card
               affordance; a switch row does not want it. Neutralized here instead of in
               the vendored directive, so a Spartan update cannot silently bring it back. -->
          <label
            class="flex items-center has-data-checked:bg-transparent dark:has-data-checked:bg-transparent"
            hlmFieldLabel
          >
            <hlm-switch
              class="mr-2"
              [formField]="signalForm.isSystem"
              inputId="isSystem"
            />
            {{ t('reporting.report.IsSystem') }}
          </label>
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-6">
          <label hlmFieldLabel>
            {{ t('reporting.report.Visibility') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <input
            id="visibility"
            aria-required="true"
            [formField]="signalForm.visibility"
            hlmInput
          />
          @for (error of signalForm.visibility().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-6">
          <label hlmFieldLabel>
            {{ t('reporting.report.LastRunAt') }}
          </label>
          <au-datetime-picker
            [formField]="signalForm.lastRunAt"
            inputId="lastRunAt"
          />
          @for (error of signalForm.lastRunAt().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-6">
          <label hlmFieldLabel>
            {{ t('reporting.report.LastRowCount') }}
          </label>
          <input
            id="lastRowCount"
            type="number"
            [formField]="signalForm.lastRowCount"
            step="1"
            hlmInput
          />
          @for (error of signalForm.lastRowCount().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
      </form>
    </ng-container>
  `,
})
export class ReportFormComponent {
  // inputs
  readonly initial = input<ReportingReport | null>(null);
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
  readonly save = output<ReportingReport>();
  readonly cancel = output<void>();

  // form
  protected readonly model = linkedSignal<{
    id: string | null;
    definitionKey: string;
    name: string;
    description: string;
    categoryId: string | null;
    owner: string;
    updateFrequency: string;
    selection: string | null;
    isSystem: boolean;
    accountId: string | null;
    visibility: string;
    tenantId: string | null;
    lastRunAt: string | null;
    lastRowCount: number | null;
  }>(() => {
    const init = this.initial();
    return {
      id: init?.id ?? null,
      definitionKey: init?.definitionKey ?? '',
      name: init?.name ?? '',
      description: init?.description ?? '',
      categoryId: init?.categoryId ?? null,
      owner: init?.owner ?? '',
      updateFrequency: init?.updateFrequency ?? '',
      selection: init?.selection ?? null,
      isSystem: init?.isSystem ?? false,
      accountId: init?.accountId ?? null,
      visibility: init?.visibility ?? '',
      tenantId: init?.tenantId ?? null,
      lastRunAt: init?.lastRunAt ?? null,
      lastRowCount: init?.lastRowCount ?? null,
    };
  });

  readonly signalForm = form(this.model, (path) => {
    required(path.definitionKey);
    maxLength(path.definitionKey, 128);
    required(path.name);
    maxLength(path.name, 256);
    required(path.categoryId);
    maxLength(path.owner, 128);
    maxLength(path.updateFrequency, 64);
    required(path.selection);
    required(path.visibility);
    maxLength(path.visibility, 16);
  });

  submit(): void {
    submit(this.signalForm, async () => {
      this.save.emit(this.model() as unknown as ReportingReport);
    });
  }
}
