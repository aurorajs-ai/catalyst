/**
 * @aurora-catalyst-generated
 * @source cliter/automation/rules-engine-condition.aurora.yaml
 */
import { Component, input, linkedSignal, output } from '@angular/core';
import { form, FormField, maxLength, required, submit } from '@angular/forms/signals';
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
  selector: 'au-rules-engine-condition-form-embed',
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
        id="rules-engine-condition-form-embed"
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
export class RulesEngineConditionFormEmbedComponent {
  // inputs
  readonly initial = input<AutomationRulesEngineCondition | null>(null);
  readonly mode = input.required<'new' | 'edit'>();
  // createOnly (add-create-only-property-semantics): same rationale as the
  // standalone form (see __module_name__-form.component.ts.eta) — `mode`
  // stays the ROUTE/presentation mode, `transportMode` is the mode this
  // save actually travels as when the two diverge. Optional and always
  // declared (like `mode`): falls back to `mode()` wherever the caller has
  // nothing different to report.
  readonly transportMode = input<'new' | 'edit'>();
  readonly parentValue = input.required<string>();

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
    fieldId: string | null;
    operatorId: string | null;
    value: string;
  }>(() => {
    const init = this.initial();
    return {
      id: init?.id ?? null,
      fieldId: init?.fieldId ?? null,
      operatorId: init?.operatorId ?? null,
      value: init?.value ?? '',
    };
  });

  readonly signalForm = form(this.model, (path) => {
    required(path.fieldId);
    required(path.operatorId);
    maxLength(path.value, 255);
  });

  submit(): void {
    // Signal Forms `submit()` marks every field touched and runs the action
    // only when the form is valid. The parent FK is injected here because it is
    // not part of the embedded form model.
    submit(this.signalForm, async () => {
      const payload = {
        ...this.model(),
        ...((this.transportMode() ?? this.mode()) === 'edit' ? {} : { ruleId: this.parentValue() }),
      } as unknown as AutomationRulesEngineCondition;
      this.save.emit(payload);
    });
  }
}
