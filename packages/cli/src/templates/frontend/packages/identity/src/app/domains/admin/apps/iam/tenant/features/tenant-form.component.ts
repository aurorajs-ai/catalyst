/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/tenant.module.yaml
 */
import { Component, input, linkedSignal, output } from '@angular/core';
import { disabled, form, FormField, maxLength, required, submit } from '@angular/forms/signals';
import { SearchSelect, ToOptionsPipe, ValidationMessagePipe } from '@aurora';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmSwitchImports } from '@spartan-ng/helm/switch';
import { type IamTenant } from '@src/src/app/aurora.types';

@Component({
  selector: 'au-tenant-form',
  imports: [
    FormField,
    TranslocoDirective,
    ValidationMessagePipe,
    HlmFieldImports,
    HlmInputImports,
    HlmSwitchImports,
    SearchSelect,
    ToOptionsPipe,
  ],
  providers: [provideTranslocoScope('iam')],
  template: `
    <ng-container *transloco="let t; scope: 'iam'">
      <form
        id="tenant-form"
        class="grid grid-cols-1 gap-x-4 gap-y-5 md:grid-cols-12"
        novalidate
        (submit)="$event.preventDefault(); submit()"
      >
        <hlm-field class="col-span-12 md:col-span-12">
          <label hlmFieldLabel>
            {{ t('iam.tenant.ParentId') }}
          </label>
          <au-search-select
            [inputId]="'parentId'"
            [formField]="signalForm.parentId"
            [options]="parentOptions() | toOptions: '{name}'"
            [placeholder]="t('Select')"
            [emptyMessage]="t('NoResults')"
          />
          @for (error of signalForm.parentId().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-12">
          <label hlmFieldLabel>
            {{ t('iam.tenant.Name') }}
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
            {{ t('iam.tenant.Code') }}
          </label>
          <input
            id="code"
            [formField]="signalForm.code"
            hlmInput
          />
          @for (error of signalForm.code().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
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
              [formField]="signalForm.isActive"
              inputId="isActive"
            />
            {{ t('iam.tenant.IsActive') }}
          </label>
        </hlm-field>
      </form>
    </ng-container>
  `,
})
export class TenantFormComponent {
  // inputs
  readonly initial = input<IamTenant | null>(null);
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
  readonly save = output<IamTenant>();
  readonly cancel = output<void>();
  readonly parentOptions = input<IamTenant[]>([]);
  // T-201: a managed tenant (managedBy != null) is shown read-only — every field disabled,
  // no Save. Defaulted (not required): the schema's `disabled()` calls read this eagerly at
  // form construction, before inputs bind (same reasoning as account-form.component.ts).
  readonly locked = input<boolean>(false);

  // form
  protected readonly model = linkedSignal<{
    id: string | null;
    parentId: string | null;
    name: string;
    code: string;
    logo: string | null;
    isActive: boolean;
  }>(() => {
    const init = this.initial();
    return {
      id: init?.id ?? null,
      parentId: init?.parentId ?? null,
      name: init?.name ?? '',
      code: init?.code ?? '',
      logo: init?.logo ?? null,
      isActive: init?.isActive ?? false,
    };
  });

  readonly signalForm = form(this.model, (path) => {
    required(path.name);
    maxLength(path.name, 128);
    maxLength(path.code, 64);

    // T-201: managed record lock — every field disabled when `locked()` (View mode).
    disabled(path.parentId, { when: () => this.locked() });
    disabled(path.name, { when: () => this.locked() });
    disabled(path.code, { when: () => this.locked() });
    disabled(path.isActive, { when: () => this.locked() });
  });

  submit(): void {
    submit(this.signalForm, async () => {
      this.save.emit(this.model() as unknown as IamTenant);
    });
  }
}
