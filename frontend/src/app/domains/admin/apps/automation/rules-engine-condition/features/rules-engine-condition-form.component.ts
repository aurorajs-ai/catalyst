/**
 * @aurora-catalyst-generated
 * @source cliter/automation/rules-engine-condition.aurora.yaml
 */
import { Component, effect, input, linkedSignal, output, signal } from '@angular/core';
import { disabled, form, FormField, maxLength, required, submit } from '@angular/forms/signals';
import { itemLabelOf, ValidationMessagePipe } from '@aurora';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmSelectImports } from '@spartan-ng/helm/select';
import {
  type AutomationRulesEngineCondition,
  type AutomationRulesEngineField,
  type AutomationRulesEngineOperator,
} from '@src/src/app/aurora.types';

@Component({
  selector: 'au-rules-engine-condition-form',
  imports: [
    FormField,
    TranslocoDirective,
    ValidationMessagePipe,
    HlmFieldImports,
    HlmInputImports,
    HlmSelectImports,
  ],
  providers: [provideTranslocoScope('automation')],
  template: `
    <ng-container *transloco="let t; scope: 'automation'">
      <form
        id="rules-engine-condition-form"
        class="grid grid-cols-1 gap-x-4 gap-y-5 md:grid-cols-12"
        novalidate
        (submit)="$event.preventDefault(); submit()"
      >
        <hlm-field class="col-span-12 md:col-span-4">
          <label hlmFieldLabel>
            {{ t('automation.rules-engine-condition.FieldId') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <hlm-select
            [formField]="signalForm.fieldId"
            [itemToString]="fieldItemToString"
          >
            <hlm-select-trigger
              aria-required="true"
              class="w-full"
              buttonId="fieldId"
            >
              <hlm-select-value placeholder="{{ t('Select') }}" />
            </hlm-select-trigger>
            <hlm-select-content *hlmSelectPortal>
              @for (option of fieldOptions(); track option.id) {
                <hlm-select-item [value]="option.id">{{ option.label }}</hlm-select-item>
              }
            </hlm-select-content>
          </hlm-select>
          @for (error of signalForm.fieldId().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-4">
          <label hlmFieldLabel>
            {{ t('automation.rules-engine-condition.OperatorId') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <hlm-select
            [formField]="signalForm.operatorId"
            [itemToString]="operatorItemToString"
          >
            <hlm-select-trigger
              aria-required="true"
              class="w-full"
              buttonId="operatorId"
            >
              <hlm-select-value placeholder="{{ t('Select') }}" />
            </hlm-select-trigger>
            <hlm-select-content *hlmSelectPortal>
              @for (option of operatorOptions(); track option.id) {
                <hlm-select-item [value]="option.id">{{ option.label }}</hlm-select-item>
              }
            </hlm-select-content>
          </hlm-select>
          @for (error of signalForm.operatorId().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-12">
          <label hlmFieldLabel>
            {{ t('automation.rules-engine-condition.Value') }}
          </label>
          <input
            id="value"
            [formField]="signalForm.value"
            hlmInput
          />
          @for (error of signalForm.value().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
      </form>
    </ng-container>
  `,
})
export class RulesEngineConditionFormComponent {
  // inputs
  readonly initial = input<AutomationRulesEngineCondition | null>(null);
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
  readonly save = output<AutomationRulesEngineCondition>();
  readonly cancel = output<void>();
  readonly fieldOptions = input<AutomationRulesEngineField[]>([]);
  readonly operatorOptions = input<AutomationRulesEngineOperator[]>([]);

  protected readonly fieldItemToString = itemLabelOf(this.fieldOptions, '{label}');
  protected readonly operatorItemToString = itemLabelOf(this.operatorOptions, '{label}');

  // form
  protected readonly model = linkedSignal<{
    id: string | null;
    ruleId: string | null;
    fieldId: string | null;
    operatorId: string | null;
    value: string;
  }>(() => {
    const init = this.initial();
    return {
      id: init?.id ?? null,
      ruleId: init?.ruleId ?? null,
      fieldId: init?.fieldId ?? null,
      operatorId: init?.operatorId ?? null,
      value: init?.value ?? '',
    };
  });

  // disabled()'s `when` must not read the required `mode` input: the shell's
  // Save button reads `signalForm().invalid()` before this component's inputs
  // are bound, and that read throws NG0950. An effect runs after the binding.
  private readonly createOnlyEditTransport = signal(false);
  private readonly syncCreateOnlyEditTransport = effect(() => {
    this.createOnlyEditTransport.set((this.transportMode() ?? this.mode()) === 'edit');
  });

  readonly signalForm = form(this.model, (path) => {
    required(path.fieldId);
    required(path.operatorId);
    maxLength(path.value, 255);
    disabled(path.ruleId, { when: () => this.createOnlyEditTransport() });
  });

  submit(): void {
    submit(this.signalForm, async () => {
      const { ruleId, ...createOnlyRest } = this.model();
      this.save.emit(
        ((this.transportMode() ?? this.mode()) === 'edit'
          ? createOnlyRest
          : this.model()) as unknown as AutomationRulesEngineCondition,
      );
    });
  }
}
