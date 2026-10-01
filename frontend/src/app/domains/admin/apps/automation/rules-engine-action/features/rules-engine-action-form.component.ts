/**
 * @aurora-catalyst-generated
 * @source cliter/automation/rules-engine-action.aurora.yaml
 */
import { Component, effect, input, linkedSignal, output, signal } from '@angular/core';
import { disabled, form, FormField, required, submit, validate } from '@angular/forms/signals';
import { itemLabelOf, ValidationMessagePipe } from '@aurora';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmSelectImports } from '@spartan-ng/helm/select';
/* #region AI customizations */
import { HlmTextareaImports } from '@spartan-ng/helm/textarea';
/* #endregion AI customizations */
import {
  type AutomationRulesEngineAction,
  type AutomationRulesEngineActionType,
} from '@src/src/app/aurora.types';
/* #region AI customizations */
import {
  isParametersTextValid,
  parametersToText,
  textToParameters,
} from './rules-engine-action-parameters';
/* #endregion AI customizations */

@Component({
  selector: 'au-rules-engine-action-form',
  imports: [
    FormField,
    TranslocoDirective,
    ValidationMessagePipe,
    HlmFieldImports,
    HlmInputImports,
    HlmSelectImports,
    /* #region AI customizations */
    HlmTextareaImports,
    /* #endregion AI customizations */
  ],
  providers: [provideTranslocoScope('automation')],
  template: `
    <ng-container *transloco="let t; scope: 'automation'">
      <form
        id="rules-engine-action-form"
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
        <!-- #region AI customizations -->
        <hlm-field class="col-span-12 md:col-span-12">
          <label hlmFieldLabel>
            {{ t('automation.rules-engine-action.Parameters') }}
          </label>
          <textarea
            id="parameters"
            class="font-mono"
            [formField]="signalForm.parameters"
            rows="6"
            hlmTextarea
          ></textarea>
          @for (error of signalForm.parameters().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ t('automation.rules-engine-action.ParametersInvalidJson') }}
            </hlm-field-error>
          }
        </hlm-field>
        <!-- #endregion AI customizations -->
      </form>
    </ng-container>
  `,
})
export class RulesEngineActionFormComponent {
  // inputs
  readonly initial = input<AutomationRulesEngineAction | null>(null);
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
  readonly save = output<AutomationRulesEngineAction>();
  readonly cancel = output<void>();
  readonly actionTypeOptions = input<AutomationRulesEngineActionType[]>([]);

  protected readonly actionTypeItemToString = itemLabelOf(this.actionTypeOptions, '{label}');

  // form
  protected readonly model = linkedSignal<{
    id: string | null;
    ruleId: string | null;
    actionTypeId: string | null;
    parameters: string;
    sort: number | null;
  }>(() => {
    const init = this.initial();
    return {
      id: init?.id ?? null,
      ruleId: init?.ruleId ?? null,
      actionTypeId: init?.actionTypeId ?? null,
      /* #region AI customizations */
      parameters: parametersToText(init?.parameters),
      /* #endregion AI customizations */
      sort: init?.sort ?? 0,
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
    required(path.actionTypeId);
    required(path.sort);
    /* #region AI customizations */
    validate(path.parameters, ({ value }) =>
      isParametersTextValid(value()) ? [] : [{ kind: 'invalidJson' }],
    );
    /* #endregion AI customizations */
    disabled(path.ruleId, { when: () => this.createOnlyEditTransport() });
  });

  submit(): void {
    submit(this.signalForm, async () => {
      /* #region AI customizations */
      const { parameters, ...withRuleId } = this.model();
      const model = { ...withRuleId, parameters: textToParameters(parameters) };
      const { ruleId, ...createOnlyRest } = model;
      /* #endregion AI customizations */
      this.save.emit(
        ((this.transportMode() ?? this.mode()) === 'edit'
          ? createOnlyRest
          : model) as unknown as AutomationRulesEngineAction,
      );
    });
  }
}
