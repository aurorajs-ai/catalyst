/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/state-machine-machine.module.yaml
 */
import { Component, effect, input, linkedSignal, output, signal } from '@angular/core';
import { disabled, form, FormField, maxLength, required, submit } from '@angular/forms/signals';
import { ValidationMessagePipe } from '@aurora';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { type AutomationStateMachineMachine } from '@src/src/app/aurora.types';

@Component({
  selector: 'au-state-machine-machine-form',
  imports: [FormField, TranslocoDirective, ValidationMessagePipe, HlmFieldImports, HlmInputImports],
  providers: [provideTranslocoScope('automation')],
  template: `
    <ng-container *transloco="let t; scope: 'automation'">
      <form
        id="state-machine-machine-form"
        class="grid grid-cols-1 gap-x-4 gap-y-5 md:grid-cols-12"
        novalidate
        (submit)="$event.preventDefault(); submit()"
      >
        <hlm-field class="col-span-12 md:col-span-12">
          <label hlmFieldLabel>
            {{ t('automation.state-machine-machine.EntityType') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <input
            id="entityType"
            aria-required="true"
            [formField]="signalForm.entityType"
            hlmInput
          />
          @for (error of signalForm.entityType().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-12">
          <label hlmFieldLabel>
            {{ t('automation.state-machine-machine.Field') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <input
            id="field"
            aria-required="true"
            [formField]="signalForm.field"
            hlmInput
          />
          @for (error of signalForm.field().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-12">
          <label hlmFieldLabel>
            {{ t('automation.state-machine-machine.Label') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <input
            id="label"
            aria-required="true"
            [formField]="signalForm.label"
            hlmInput
          />
          @for (error of signalForm.label().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
      </form>
    </ng-container>
  `,
})
export class StateMachineMachineFormComponent {
  // inputs
  readonly initial = input<AutomationStateMachineMachine | null>(null);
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
  readonly save = output<AutomationStateMachineMachine>();
  readonly cancel = output<void>();

  // form
  protected readonly model = linkedSignal<{
    id: string | null;
    entityType: string;
    field: string;
    label: string;
  }>(() => {
    const init = this.initial();
    return {
      id: init?.id ?? null,
      entityType: init?.entityType ?? '',
      field: init?.field ?? '',
      label: init?.label ?? '',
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
    required(path.entityType);
    maxLength(path.entityType, 128);
    required(path.field);
    maxLength(path.field, 128);
    required(path.label);
    maxLength(path.label, 128);
    disabled(path.entityType, { when: () => this.createOnlyEditTransport() });
    disabled(path.field, { when: () => this.createOnlyEditTransport() });
  });

  submit(): void {
    submit(this.signalForm, async () => {
      const { entityType, field, ...createOnlyRest } = this.model();
      this.save.emit(
        ((this.transportMode() ?? this.mode()) === 'edit'
          ? createOnlyRest
          : this.model()) as unknown as AutomationStateMachineMachine,
      );
    });
  }
}
