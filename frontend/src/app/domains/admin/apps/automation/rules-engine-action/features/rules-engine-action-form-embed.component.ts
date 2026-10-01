/**
 * @aurora-catalyst-generated
 * @source cliter/automation/rules-engine-action.aurora.yaml
 */
import { Component, input, linkedSignal, output } from '@angular/core';
import { form, FormField, required, submit } from '@angular/forms/signals';
import { itemLabelOf, ValidationMessagePipe } from '@aurora';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmSelectImports } from '@spartan-ng/helm/select';
import {
  type AutomationRulesEngineAction,
  type AutomationRulesEngineActionType,
} from '@src/src/app/aurora.types';

@Component({
  selector: 'au-rules-engine-action-form-embed',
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
        id="rules-engine-action-form-embed"
        class="grid grid-cols-1 gap-x-4 gap-y-5 md:grid-cols-12"
        novalidate
        (submit)="$event.preventDefault(); submit()"
      >
        <hlm-field class="col-span-12 md:col-span-4">
          <label hlmFieldLabel>
            {{ t('automation.rules-engine-action.ActionTypeId') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <hlm-select
            [formField]="signalForm.actionTypeId"
            [itemToString]="actionTypeItemToString"
          >
            <hlm-select-trigger
              aria-required="true"
              class="w-full"
              buttonId="actionTypeId"
            >
              <hlm-select-value placeholder="{{ t('Select') }}" />
            </hlm-select-trigger>
            <hlm-select-content *hlmSelectPortal>
              @for (option of actionTypeOptions(); track option.id) {
                <hlm-select-item [value]="option.id">{{ option.label }}</hlm-select-item>
              }
            </hlm-select-content>
          </hlm-select>
          @for (error of signalForm.actionTypeId().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-8">
          <label hlmFieldLabel>
            {{ t('automation.rules-engine-action.Sort') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <input
            id="sort"
            aria-required="true"
            type="number"
            [formField]="signalForm.sort"
            step="1"
            hlmInput
          />
          @for (error of signalForm.sort().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
      </form>
    </ng-container>
  `,
})
export class RulesEngineActionFormEmbedComponent {
  // inputs
  readonly initial = input<AutomationRulesEngineAction | null>(null);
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
  readonly save = output<AutomationRulesEngineAction>();
  readonly cancel = output<void>();
  readonly actionTypeOptions = input<AutomationRulesEngineActionType[]>([]);

  protected readonly actionTypeItemToString = itemLabelOf(this.actionTypeOptions, '{label}');

  // form
  protected readonly model = linkedSignal<{
    id: string | null;
    actionTypeId: string | null;
    parameters: string | null;
    sort: number | null;
  }>(() => {
    const init = this.initial();
    return {
      id: init?.id ?? null,
      actionTypeId: init?.actionTypeId ?? null,
      parameters: init?.parameters ?? null,
      sort: init?.sort ?? 0,
    };
  });

  readonly signalForm = form(this.model, (path) => {
    required(path.actionTypeId);
    required(path.sort);
  });

  submit(): void {
    // Signal Forms `submit()` marks every field touched and runs the action
    // only when the form is valid. The parent FK is injected here because it is
    // not part of the embedded form model.
    submit(this.signalForm, async () => {
      const payload = {
        ...this.model(),
        ...((this.transportMode() ?? this.mode()) === 'edit' ? {} : { ruleId: this.parentValue() }),
      } as unknown as AutomationRulesEngineAction;
      this.save.emit(payload);
    });
  }
}
