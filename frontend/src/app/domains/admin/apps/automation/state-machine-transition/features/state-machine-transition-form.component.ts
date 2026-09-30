/**
 * @aurora-catalyst-generated
 * @source cliter/automation/state-machine-transition.aurora.yaml
 */
import { Component, effect, input, linkedSignal, output, signal } from '@angular/core';
import { disabled, form, FormField, submit } from '@angular/forms/signals';
import {} from '@aurora';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmSwitchImports } from '@spartan-ng/helm/switch';
import { type AutomationStateMachineTransition } from '@src/src/app/aurora.types';

@Component({
  selector: 'au-state-machine-transition-form',
  imports: [FormField, TranslocoDirective, HlmFieldImports, HlmSwitchImports],
  providers: [provideTranslocoScope('automation')],
  template: `
    <ng-container *transloco="let t; scope: 'automation'">
      <form
        id="state-machine-transition-form"
        class="grid grid-cols-1 gap-x-4 gap-y-5 md:grid-cols-12"
        novalidate
        (submit)="$event.preventDefault(); submit()"
      >
        <hlm-field class="col-span-12 pt-9 md:col-span-12">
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
              [formField]="signalForm.isAutomatic"
              inputId="isAutomatic"
            />
            {{ t('automation.state-machine-transition.IsAutomatic') }}
          </label>
        </hlm-field>
      </form>
    </ng-container>
  `,
})
export class StateMachineTransitionFormComponent {
  // inputs
  readonly initial = input<AutomationStateMachineTransition | null>(null);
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
  readonly save = output<AutomationStateMachineTransition>();
  readonly cancel = output<void>();

  // form
  protected readonly model = linkedSignal<{
    id: string | null;
    machineId: string | null;
    fromStateId: string | null;
    toStateId: string | null;
    isAutomatic: boolean;
  }>(() => {
    const init = this.initial();
    return {
      id: init?.id ?? null,
      machineId: init?.machineId ?? null,
      fromStateId: init?.fromStateId ?? null,
      toStateId: init?.toStateId ?? null,
      isAutomatic: init?.isAutomatic ?? false,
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
    disabled(path.machineId, { when: () => this.createOnlyEditTransport() });
  });

  submit(): void {
    submit(this.signalForm, async () => {
      const { machineId, ...createOnlyRest } = this.model();
      this.save.emit(
        ((this.transportMode() ?? this.mode()) === 'edit'
          ? createOnlyRest
          : this.model()) as unknown as AutomationStateMachineTransition,
      );
    });
  }
}
