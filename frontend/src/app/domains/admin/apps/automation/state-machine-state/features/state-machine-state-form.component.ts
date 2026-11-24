/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/state-machine-state.module.yaml
 */
import { Component, effect, input, linkedSignal, output, signal } from '@angular/core';
import { disabled, form, FormField, maxLength, required, submit } from '@angular/forms/signals';
import { ColorPickerImports, ValidationMessagePipe } from '@aurora';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmSwitchImports } from '@spartan-ng/helm/switch';
import { type AutomationStateMachineState } from '@src/src/app/aurora.types';
import { environment } from 'environments/environment';

@Component({
  selector: 'au-state-machine-state-form',
  imports: [
    FormField,
    TranslocoDirective,
    ValidationMessagePipe,
    HlmFieldImports,
    HlmInputImports,
    HlmSwitchImports,
    ColorPickerImports,
  ],
  providers: [provideTranslocoScope('automation')],
  template: `
    <ng-container *transloco="let t; scope: 'automation'">
      <form
        id="state-machine-state-form"
        class="grid grid-cols-1 gap-x-4 gap-y-5 md:grid-cols-12"
        novalidate
        (submit)="$event.preventDefault(); submit()"
      >
        <hlm-field class="col-span-12 md:col-span-6">
          <label hlmFieldLabel>
            {{ t('automation.state-machine-state.Code') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <input
            id="code"
            aria-required="true"
            [formField]="signalForm.code"
            hlmInput
          />
          @for (error of signalForm.code().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-12">
          <label hlmFieldLabel>
            {{ t('automation.state-machine-state.Name') }}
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
        <hlm-field class="col-span-12 md:col-span-4">
          <label hlmFieldLabel>
            {{ t('automation.state-machine-state.Color') }}
          </label>
          <au-color-picker
            [formField]="signalForm.color"
            inputId="color"
          />
          @for (error of signalForm.color().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 pt-9 md:col-span-3">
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
              [formField]="signalForm.isInitial"
              inputId="isInitial"
            />
            {{ t('automation.state-machine-state.IsInitial') }}
          </label>
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-5">
          <label hlmFieldLabel>
            {{ t('automation.state-machine-state.Sort') }}
          </label>
          <input
            id="sort"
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
export class StateMachineStateFormComponent {
  // inputs
  readonly initial = input<AutomationStateMachineState | null>(null);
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
  // D3: true while editing a translation whose language is not the base one —
  // disables every field in getNotI18nProperties (only the isI18n fields stay editable).
  readonly disableNotI18nFields = input<boolean>(false);
  // Embedded stores the full per-locale map on the row and the backend
  // ignores Content-Language for embedded writes — this form edits ONE
  // locale slice (defaulting to the base language) and the shell merges it
  // back into the map client-side on submit.
  readonly editLang = input<string>(environment.lang.base);

  // outputs
  readonly save = output<AutomationStateMachineState>();
  readonly cancel = output<void>();

  // form
  protected readonly model = linkedSignal<{
    id: string | null;
    machineId: string | null;
    categoryId: string | null;
    code: string;
    name: string;
    color: string;
    isInitial: boolean;
    sort: number | null;
  }>(() => {
    const init = this.initial();
    const nameMap = (init?.nameI18n ?? {}) as Record<string, string>;
    return {
      id: init?.id ?? null,
      machineId: init?.machineId ?? null,
      categoryId: init?.categoryId ?? null,
      code: init?.code ?? '',
      name: nameMap[this.editLang()] ?? nameMap[environment.lang.base] ?? '',
      color: init?.color ?? '',
      isInitial: init?.isInitial ?? false,
      sort: init?.sort ?? null,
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
    required(path.code);
    maxLength(path.code, 64);
    required(path.name);
    maxLength(path.name, 128);
    maxLength(path.color, 8);
    disabled(path.id, { when: () => this.disableNotI18nFields() });
    disabled(path.machineId, { when: () => this.disableNotI18nFields() });
    disabled(path.categoryId, { when: () => this.disableNotI18nFields() });
    disabled(path.code, { when: () => this.disableNotI18nFields() });
    disabled(path.color, { when: () => this.disableNotI18nFields() });
    disabled(path.isInitial, { when: () => this.disableNotI18nFields() });
    disabled(path.sort, { when: () => this.disableNotI18nFields() });
    disabled(path.machineId, { when: () => this.createOnlyEditTransport() });
    disabled(path.code, { when: () => this.createOnlyEditTransport() });
  });

  submit(): void {
    submit(this.signalForm, async () => {
      const { name, ...rest } = this.model();
      const nameI18n = { ...((this.initial()?.nameI18n ?? {}) as Record<string, string>) };
      if (name.trim()) {
        nameI18n[this.editLang()] = name;
      } else {
        delete nameI18n[this.editLang()];
      }
      const { machineId, code, ...createOnlyRest } = rest;
      this.save.emit({
        ...((this.transportMode() ?? this.mode()) === 'edit' ? createOnlyRest : rest),
        nameI18n,
      } as unknown as AutomationStateMachineState);
    });
  }
}
