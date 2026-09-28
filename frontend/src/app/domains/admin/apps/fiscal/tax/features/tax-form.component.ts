/**
 * @aurora-catalyst-generated
 * @source cliter/fiscal/tax.aurora.yaml
 */
import { Component, computed, input, linkedSignal, output } from '@angular/core';
import { form, FormField, maxLength, required, submit } from '@angular/forms/signals';
import { itemLabelOf, ValidationMessagePipe } from '@aurora';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmSelectImports } from '@spartan-ng/helm/select';
import { HlmSwitchImports } from '@spartan-ng/helm/switch';
import {
  type CommonAdministrativeAreaLevel1,
  type CommonCountry,
  type FiscalTax,
  type FiscalTaxGroup,
} from '@src/src/app/aurora.types';

@Component({
  selector: 'au-tax-form',
  imports: [
    FormField,
    TranslocoDirective,
    ValidationMessagePipe,
    HlmFieldImports,
    HlmInputImports,
    HlmSwitchImports,
    HlmSelectImports,
  ],
  providers: [provideTranslocoScope('fiscal')],
  template: `
    <ng-container *transloco="let t; scope: 'fiscal'">
      <form
        id="tax-form"
        class="grid grid-cols-1 gap-x-4 gap-y-5 md:grid-cols-12"
        novalidate
        (submit)="$event.preventDefault(); submit()"
      >
        <hlm-field class="col-span-12 md:col-span-6">
          <label hlmFieldLabel>
            {{ t('fiscal.tax.ExternalId') }}
          </label>
          <input
            id="externalId"
            [formField]="signalForm.externalId"
            hlmInput
          />
          @for (error of signalForm.externalId().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-6">
          <label hlmFieldLabel>
            {{ t('fiscal.tax.Code') }}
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
            {{ t('fiscal.tax.Name') }}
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
            {{ t('fiscal.tax.Percentage') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <input
            id="percentage"
            aria-required="true"
            type="number"
            [formField]="signalForm.percentage"
            step="0.01"
            hlmInput
          />
          @for (error of signalForm.percentage().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-4">
          <label hlmFieldLabel>
            {{ t('fiscal.tax.TaxGroupId') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <hlm-select
            [formField]="signalForm.taxGroupId"
            [itemToString]="taxGroupItemToString"
          >
            <hlm-select-trigger
              aria-required="true"
              class="w-full"
              buttonId="taxGroupId"
            >
              <hlm-select-value placeholder="{{ t('Select') }}" />
            </hlm-select-trigger>
            <hlm-select-content *hlmSelectPortal>
              @for (option of taxGroupOptions(); track option.id) {
                <hlm-select-item [value]="option.id">{{ option.name }}</hlm-select-item>
              }
            </hlm-select-content>
          </hlm-select>
          @for (error of signalForm.taxGroupId().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-4">
          <label hlmFieldLabel>
            {{ t('fiscal.tax.Category') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <hlm-select [formField]="signalForm.category">
            <hlm-select-trigger
              aria-required="true"
              class="w-full"
              buttonId="category"
            >
              <hlm-select-placeholder>{{ t('Select') }}</hlm-select-placeholder>
              <ng-template
                hlmSelectValueTemplate
                let-value
              >
                {{ t('fiscal.tax.Category.' + value) }}
              </ng-template>
            </hlm-select-trigger>
            <hlm-select-content *hlmSelectPortal>
              <hlm-select-item value="STANDARD_VAT">
                {{ t('fiscal.tax.Category.STANDARD_VAT') }}
              </hlm-select-item>
              <hlm-select-item value="EXEMPT_VAT">
                {{ t('fiscal.tax.Category.EXEMPT_VAT') }}
              </hlm-select-item>
              <hlm-select-item value="INTRA_COMMUNITY">
                {{ t('fiscal.tax.Category.INTRA_COMMUNITY') }}
              </hlm-select-item>
              <hlm-select-item value="REVERSE_CHARGE">
                {{ t('fiscal.tax.Category.REVERSE_CHARGE') }}
              </hlm-select-item>
              <hlm-select-item value="EQUIVALENCE_SURCHARGE">
                {{ t('fiscal.tax.Category.EQUIVALENCE_SURCHARGE') }}
              </hlm-select-item>
              <hlm-select-item value="WITHHOLDING">
                {{ t('fiscal.tax.Category.WITHHOLDING') }}
              </hlm-select-item>
              <hlm-select-item value="RENTAL_WITHHOLDING">
                {{ t('fiscal.tax.Category.RENTAL_WITHHOLDING') }}
              </hlm-select-item>
              <hlm-select-item value="PASS_THROUGH">
                {{ t('fiscal.tax.Category.PASS_THROUGH') }}
              </hlm-select-item>
              <hlm-select-item value="EXPORT">
                {{ t('fiscal.tax.Category.EXPORT') }}
              </hlm-select-item>
              <hlm-select-item value="EU_CONSUMER_VAT">
                {{ t('fiscal.tax.Category.EU_CONSUMER_VAT') }}
              </hlm-select-item>
              <hlm-select-item value="IMPORT_CUSTOMS">
                {{ t('fiscal.tax.Category.IMPORT_CUSTOMS') }}
              </hlm-select-item>
              <hlm-select-item value="IMPORT_SERVICES">
                {{ t('fiscal.tax.Category.IMPORT_SERVICES') }}
              </hlm-select-item>
              <hlm-select-item value="IMPORT_PENDING_CUSTOMS">
                {{ t('fiscal.tax.Category.IMPORT_PENDING_CUSTOMS') }}
              </hlm-select-item>
              <hlm-select-item value="AGRICULTURE">
                {{ t('fiscal.tax.Category.AGRICULTURE') }}
              </hlm-select-item>
            </hlm-select-content>
          </hlm-select>
          @for (error of signalForm.category().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-3">
          <label hlmFieldLabel>
            {{ t('fiscal.tax.Scope') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <hlm-select [formField]="signalForm.scope">
            <hlm-select-trigger
              aria-required="true"
              class="w-full"
              buttonId="scope"
            >
              <hlm-select-placeholder>{{ t('Select') }}</hlm-select-placeholder>
              <ng-template
                hlmSelectValueTemplate
                let-value
              >
                {{ t('fiscal.tax.Scope.' + value) }}
              </ng-template>
            </hlm-select-trigger>
            <hlm-select-content *hlmSelectPortal>
              <hlm-select-item value="PURCHASES">
                {{ t('fiscal.tax.Scope.PURCHASES') }}
              </hlm-select-item>
              <hlm-select-item value="SALES">
                {{ t('fiscal.tax.Scope.SALES') }}
              </hlm-select-item>
            </hlm-select-content>
          </hlm-select>
          @for (error of signalForm.scope().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-4">
          <label hlmFieldLabel>
            {{ t('fiscal.tax.CountryId') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <hlm-select
            [formField]="signalForm.countryId"
            [itemToString]="countryItemToString"
          >
            <hlm-select-trigger
              aria-required="true"
              class="w-full"
              buttonId="countryId"
            >
              <hlm-select-value placeholder="{{ t('Select') }}" />
            </hlm-select-trigger>
            <hlm-select-content *hlmSelectPortal>
              @for (option of countryOptions(); track option.id) {
                <hlm-select-item [value]="option.id">{{ option.name }}</hlm-select-item>
              }
            </hlm-select-content>
          </hlm-select>
          @for (error of signalForm.countryId().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-4">
          <label hlmFieldLabel>
            {{ t('fiscal.tax.AdministrativeAreaLevel1Id') }}
          </label>
          <hlm-select
            [formField]="signalForm.administrativeAreaLevel1Id"
            [itemToString]="administrativeAreaLevel1ItemToString"
          >
            <hlm-select-trigger
              class="w-full"
              buttonId="administrativeAreaLevel1Id"
            >
              <hlm-select-value placeholder="{{ t('Select') }}" />
            </hlm-select-trigger>
            <hlm-select-content *hlmSelectPortal>
              @for (option of administrativeAreaLevel1Options(); track option.id) {
                <hlm-select-item [value]="option.id">{{ option.name }}</hlm-select-item>
              }
            </hlm-select-content>
          </hlm-select>
          @for (error of signalForm.administrativeAreaLevel1Id().errors(); track error.kind) {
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
            {{ t('fiscal.tax.IsActive') }}
          </label>
        </hlm-field>
      </form>
    </ng-container>
  `,
})
export class TaxFormComponent {
  // inputs
  readonly initial = input<FiscalTax | null>(null);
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
  readonly save = output<FiscalTax>();
  readonly cancel = output<void>();
  readonly taxGroupOptions = input<FiscalTaxGroup[]>([]);
  readonly countryOptions = input<CommonCountry[]>([]);
  readonly administrativeAreaLevel1Options = input<CommonAdministrativeAreaLevel1[]>([]);

  protected readonly taxGroupItemToString = itemLabelOf(this.taxGroupOptions);

  /* #region customizations */
  // CommonCountry.name is nullable (i18n-embedded: null when the row has no
  // translation for the active language), but itemLabelOf requires a
  // non-optional `name`. Coerced to '' at the call site, mirroring
  // legal-entity-form.component.ts.
  protected readonly countryItemToString = itemLabelOf(
    computed(() => this.countryOptions().map((option) => ({ ...option, name: option.name ?? '' }))),
  );
  /* #endregion customizations */
  // CommonAdministrativeAreaLevel1.name is non-nullable, unlike CommonCountry.name — no guard needed here.
  protected readonly administrativeAreaLevel1ItemToString = itemLabelOf(
    this.administrativeAreaLevel1Options,
  );

  // form
  protected readonly model = linkedSignal<{
    id: string | null;
    externalId: string;
    code: string;
    name: string;
    percentage: number | null;
    taxGroupId: string | null;
    category: string | null;
    scope: string | null;
    countryId: string | null;
    administrativeAreaLevel1Id: string | null;
    isActive: boolean;
  }>(() => {
    const init = this.initial();
    return {
      id: init?.id ?? null,
      externalId: init?.externalId ?? '',
      code: init?.code ?? '',
      name: init?.name ?? '',
      percentage: init?.percentage ?? null,
      taxGroupId: init?.taxGroupId ?? null,
      category: init?.category ?? null,
      scope: init?.scope ?? null,
      countryId: init?.countryId ?? null,
      administrativeAreaLevel1Id: init?.administrativeAreaLevel1Id ?? null,
      isActive: init?.isActive ?? true,
    };
  });

  readonly signalForm = form(this.model, (path) => {
    maxLength(path.externalId, 64);
    required(path.code);
    maxLength(path.code, 64);
    required(path.name);
    maxLength(path.name, 128);
    required(path.percentage);
    required(path.taxGroupId);
    required(path.category);
    required(path.scope);
    required(path.countryId);
  });

  submit(): void {
    submit(this.signalForm, async () => {
      this.save.emit(this.model() as unknown as FiscalTax);
    });
  }
}
