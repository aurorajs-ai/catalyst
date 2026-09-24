/**
 * @aurora-catalyst-generated
 * @source cliter/tools/custom-field-definition.aurora.yaml
 */
import { Component, effect, input, linkedSignal, output, signal } from '@angular/core';
import { disabled, form, FormField, maxLength, required, submit } from '@angular/forms/signals';
import { SearchSelect, ToOptionsPipe, ValidationMessagePipe } from '@aurora';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmSelectImports } from '@spartan-ng/helm/select';
import { HlmSwitchImports } from '@spartan-ng/helm/switch';
import {
  type ToolsCustomFieldDefinition,
  type ToolsCustomFieldGroup,
} from '@src/src/app/aurora.types';
import { environment } from 'environments/environment';

@Component({
  selector: 'au-custom-field-definition-form',
  imports: [
    FormField,
    TranslocoDirective,
    ValidationMessagePipe,
    HlmFieldImports,
    HlmInputImports,
    HlmSwitchImports,
    HlmSelectImports,
    SearchSelect,
    ToOptionsPipe,
  ],
  providers: [provideTranslocoScope('tools')],
  template: `
    <ng-container *transloco="let t; scope: 'tools'">
      <form
        id="custom-field-definition-form"
        class="grid grid-cols-1 gap-x-4 gap-y-5 md:grid-cols-12"
        novalidate
        (submit)="$event.preventDefault(); submit()"
      >
        <hlm-field class="col-span-12 md:col-span-6">
          <label hlmFieldLabel>
            {{ t('tools.custom-field-definition.Key') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <input
            id="key"
            aria-required="true"
            [formField]="signalForm.key"
            hlmInput
          />
          @for (error of signalForm.key().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-4">
          <label hlmFieldLabel>
            {{ t('tools.custom-field-definition.GroupId') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <au-search-select
            aria-required="true"
            [inputId]="'groupId'"
            [formField]="signalForm.groupId"
            [options]="groupOptions() | toOptions: '{code}'"
            [placeholder]="t('Select')"
            [emptyMessage]="t('NoResults')"
          />
          @for (error of signalForm.groupId().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-12">
          <label hlmFieldLabel>
            {{ t('tools.custom-field-definition.Label') }}
          </label>
          <input
            id="label"
            [formField]="signalForm.label"
            hlmInput
          />
          @for (error of signalForm.label().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-4">
          <label hlmFieldLabel>
            {{ t('tools.custom-field-definition.Type') }}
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
                {{ t('tools.custom-field-definition.Type.' + value) }}
              </ng-template>
            </hlm-select-trigger>
            <hlm-select-content *hlmSelectPortal>
              <hlm-select-item value="TEXT">
                {{ t('tools.custom-field-definition.Type.TEXT') }}
              </hlm-select-item>
              <hlm-select-item value="NUMBER">
                {{ t('tools.custom-field-definition.Type.NUMBER') }}
              </hlm-select-item>
              <hlm-select-item value="DATE">
                {{ t('tools.custom-field-definition.Type.DATE') }}
              </hlm-select-item>
              <hlm-select-item value="BOOLEAN">
                {{ t('tools.custom-field-definition.Type.BOOLEAN') }}
              </hlm-select-item>
              <hlm-select-item value="SELECT">
                {{ t('tools.custom-field-definition.Type.SELECT') }}
              </hlm-select-item>
              <hlm-select-item value="MULTISELECT">
                {{ t('tools.custom-field-definition.Type.MULTISELECT') }}
              </hlm-select-item>
              <hlm-select-item value="ENCRYPTED">
                {{ t('tools.custom-field-definition.Type.ENCRYPTED') }}
              </hlm-select-item>
            </hlm-select-content>
          </hlm-select>
          @for (error of signalForm.type().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-4">
          <label hlmFieldLabel>
            {{ t('tools.custom-field-definition.Scale') }}
          </label>
          <input
            id="scale"
            type="number"
            [formField]="signalForm.scale"
            step="1"
            hlmInput
          />
          @for (error of signalForm.scale().errors(); track error.kind) {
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
              [formField]="signalForm.required"
              inputId="required"
            />
            {{ t('tools.custom-field-definition.Required') }}
          </label>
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
              [formField]="signalForm.searchable"
              inputId="searchable"
            />
            {{ t('tools.custom-field-definition.Searchable') }}
          </label>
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
              [formField]="signalForm.filterable"
              inputId="filterable"
            />
            {{ t('tools.custom-field-definition.Filterable') }}
          </label>
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-4">
          <label hlmFieldLabel>
            {{ t('tools.custom-field-definition.Sort') }}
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
        <hlm-field class="col-span-12 md:col-span-12">
          <label hlmFieldLabel>
            {{ t('tools.custom-field-definition.Classes') }}
          </label>
          <input
            id="classes"
            [formField]="signalForm.classes"
            hlmInput
          />
          @for (error of signalForm.classes().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
      </form>
    </ng-container>
  `,
})
export class CustomFieldDefinitionFormComponent {
  // inputs
  readonly initial = input<ToolsCustomFieldDefinition | null>(null);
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
  readonly save = output<ToolsCustomFieldDefinition>();
  readonly cancel = output<void>();
  readonly groupOptions = input<ToolsCustomFieldGroup[]>([]);

  // form
  protected readonly model = linkedSignal<{
    id: string | null;
    key: string;
    groupId: string | null;
    label: string;
    type: string | null;
    scale: number | null;
    required: boolean;
    searchable: boolean;
    filterable: boolean;
    sort: number | null;
    classes: string;
  }>(() => {
    const init = this.initial();
    const labelMap = (init?.labelI18n ?? {}) as Record<string, string>;
    return {
      id: init?.id ?? null,
      key: init?.key ?? '',
      groupId: init?.groupId ?? null,
      label: labelMap[this.editLang()] ?? labelMap[environment.lang.base] ?? '',
      type: init?.type ?? null,
      scale: init?.scale ?? null,
      required: init?.required ?? false,
      searchable: init?.searchable ?? false,
      filterable: init?.filterable ?? false,
      sort: init?.sort ?? null,
      classes: init?.classes ?? '',
    };
  });

  /* T-188 (fix-create-only-disabled-required-input-read): synced from
     `(transportMode() ?? mode()) === 'edit'` via `effect()`, NOT read
     directly inside disabled()'s `when` below. The detail shell's Save
     button reads `form.signalForm().invalid()` via a `#form` template
     reference BEFORE `<au-custom-field-definition-form>`'s own inputs are
     bound (the button precedes the form tag in view-frame.eta), forcing
     `when` to run before the required `mode` input has a value — reading it
     there throws NG0950. `effect()` defers its first run until AFTER Angular
     has bound every input on this component (unlike a `computed()`/
     `linkedSignal()` read, an effect never runs synchronously during
     construction).
     The signal below starts at its literal default (`false`, matching
     neither mode), not yet the real value — but a stale read is never
     observable: Angular's `detectChangesInViewWhileDirty` re-runs the WHOLE
     view (`_debug_node-chunk.mjs`, `@angular/core` 22.1.5) in a synchronous
     `while (requiresRefreshOrTraversal(lView))` loop whenever a `runEffectsInView`
     call (itself inside that same per-pass `detectChangesInView`) leaves a
     template-read signal dirty — so writing `createOnlyEditTransport` here
     forces one more synchronous retry of THIS SAME change-detection pass,
     re-evaluating disabled()'s `when` with the settled value, before that
     pass — and therefore `ApplicationRef.tick()` — ever returns. There is no
     tick, no paint, and no chance for the user to interact in between: this
     is the exact mechanism Angular effects rely on everywhere a template
     binding reads a signal an effect also writes. */
  private readonly createOnlyEditTransport = signal(false);
  private readonly syncCreateOnlyEditTransport = effect(() => {
    this.createOnlyEditTransport.set((this.transportMode() ?? this.mode()) === 'edit');
  });

  readonly signalForm = form(this.model, (path) => {
    required(path.key);
    maxLength(path.key, 64);
    required(path.groupId);
    maxLength(path.label, 128);
    required(path.type);
    maxLength(path.classes, 510);
    disabled(path.id, { when: () => this.disableNotI18nFields() });
    disabled(path.key, { when: () => this.disableNotI18nFields() });
    disabled(path.groupId, { when: () => this.disableNotI18nFields() });
    disabled(path.type, { when: () => this.disableNotI18nFields() });
    disabled(path.scale, { when: () => this.disableNotI18nFields() });
    disabled(path.required, { when: () => this.disableNotI18nFields() });
    disabled(path.searchable, { when: () => this.disableNotI18nFields() });
    disabled(path.filterable, { when: () => this.disableNotI18nFields() });
    disabled(path.sort, { when: () => this.disableNotI18nFields() });
    disabled(path.classes, { when: () => this.disableNotI18nFields() });
    disabled(path.type, { when: () => this.createOnlyEditTransport() });
  });

  submit(): void {
    submit(this.signalForm, async () => {
      const { label, ...rest } = this.model();
      const labelI18n = { ...((this.initial()?.labelI18n ?? {}) as Record<string, string>) };
      if (label.trim()) {
        labelI18n[this.editLang()] = label;
      } else {
        delete labelI18n[this.editLang()];
      }
      const { type, ...createOnlyRest } = rest;
      this.save.emit({
        ...((this.transportMode() ?? this.mode()) === 'edit' ? createOnlyRest : rest),
        labelI18n,
      } as unknown as ToolsCustomFieldDefinition);
    });
  }
}
