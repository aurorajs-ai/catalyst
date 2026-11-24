/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/partner-address.module.yaml
 */
import { Component, input, linkedSignal, output } from '@angular/core';
import { form, FormField, maxLength, required, submit } from '@angular/forms/signals';
import { itemLabelOf, ValidationMessagePipe } from '@aurora';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmSelectImports } from '@spartan-ng/helm/select';
import { HlmSwitchImports } from '@spartan-ng/helm/switch';
import { HlmTextareaImports } from '@spartan-ng/helm/textarea';
import {
  type BusinessPartnerPortalPartnerAddress,
  type CommonAdministrativeAreaLevel1,
  type CommonAdministrativeAreaLevel2,
  type CommonAdministrativeAreaLevel3,
  type CommonCountry,
} from '@src/src/app/aurora.types';

@Component({
  selector: 'au-partner-address-form-embed',
  imports: [
    FormField,
    TranslocoDirective,
    ValidationMessagePipe,
    HlmFieldImports,
    HlmInputImports,
    HlmTextareaImports,
    HlmSwitchImports,
    HlmSelectImports,
  ],
  providers: [provideTranslocoScope('business-partner-portal')],
  template: `
    <ng-container *transloco="let t; scope: 'business-partner-portal'">
      <form
        id="partner-address-form-embed"
        class="grid grid-cols-1 gap-x-4 gap-y-5 md:grid-cols-12"
        novalidate
        (submit)="$event.preventDefault(); submit()"
      >
        <hlm-field class="col-span-12 md:col-span-6">
          <label hlmFieldLabel>
            {{ t('business-partner-portal.partner-address.ExternalId') }}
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
        <hlm-field class="col-span-12 md:col-span-4">
          <label hlmFieldLabel>
            {{ t('business-partner-portal.partner-address.Type') }}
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
                {{ t('business-partner-portal.partner-address.Type.' + value) }}
              </ng-template>
            </hlm-select-trigger>
            <hlm-select-content *hlmSelectPortal>
              <hlm-select-item value="BILLING">
                {{ t('business-partner-portal.partner-address.Type.BILLING') }}
              </hlm-select-item>
              <hlm-select-item value="SHIPPING">
                {{ t('business-partner-portal.partner-address.Type.SHIPPING') }}
              </hlm-select-item>
              <hlm-select-item value="OFFICE">
                {{ t('business-partner-portal.partner-address.Type.OFFICE') }}
              </hlm-select-item>
              <hlm-select-item value="WAREHOUSE">
                {{ t('business-partner-portal.partner-address.Type.WAREHOUSE') }}
              </hlm-select-item>
              <hlm-select-item value="HEADQUARTERS">
                {{ t('business-partner-portal.partner-address.Type.HEADQUARTERS') }}
              </hlm-select-item>
              <hlm-select-item value="OTHER">
                {{ t('business-partner-portal.partner-address.Type.OTHER') }}
              </hlm-select-item>
            </hlm-select-content>
          </hlm-select>
          @for (error of signalForm.type().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-12">
          <label hlmFieldLabel>
            {{ t('business-partner-portal.partner-address.Label') }}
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
        <hlm-field class="col-span-12 md:col-span-12">
          <label hlmFieldLabel>
            {{ t('business-partner-portal.partner-address.AddressLine1') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <input
            id="addressLine1"
            aria-required="true"
            [formField]="signalForm.addressLine1"
            hlmInput
          />
          @for (error of signalForm.addressLine1().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-12">
          <label hlmFieldLabel>
            {{ t('business-partner-portal.partner-address.AddressLine2') }}
          </label>
          <input
            id="addressLine2"
            [formField]="signalForm.addressLine2"
            hlmInput
          />
          @for (error of signalForm.addressLine2().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-12">
          <label hlmFieldLabel>
            {{ t('business-partner-portal.partner-address.City') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <input
            id="city"
            aria-required="true"
            [formField]="signalForm.city"
            hlmInput
          />
          @for (error of signalForm.city().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-6">
          <label hlmFieldLabel>
            {{ t('business-partner-portal.partner-address.PostalCode') }}
          </label>
          <input
            id="postalCode"
            [formField]="signalForm.postalCode"
            hlmInput
          />
          @for (error of signalForm.postalCode().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-4">
          <label hlmFieldLabel>
            {{ t('business-partner-portal.partner-address.CountryId') }}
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
            {{ t('business-partner-portal.partner-address.AdministrativeAreaLevel1Id') }}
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

        <hlm-field class="col-span-12 md:col-span-4">
          <label hlmFieldLabel>
            {{ t('business-partner-portal.partner-address.AdministrativeAreaLevel2Id') }}
          </label>
          <hlm-select
            [formField]="signalForm.administrativeAreaLevel2Id"
            [itemToString]="administrativeAreaLevel2ItemToString"
          >
            <hlm-select-trigger
              class="w-full"
              buttonId="administrativeAreaLevel2Id"
            >
              <hlm-select-value placeholder="{{ t('Select') }}" />
            </hlm-select-trigger>
            <hlm-select-content *hlmSelectPortal>
              @for (option of administrativeAreaLevel2Options(); track option.id) {
                <hlm-select-item [value]="option.id">{{ option.name }}</hlm-select-item>
              }
            </hlm-select-content>
          </hlm-select>
          @for (error of signalForm.administrativeAreaLevel2Id().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-4">
          <label hlmFieldLabel>
            {{ t('business-partner-portal.partner-address.AdministrativeAreaLevel3Id') }}
          </label>
          <hlm-select
            [formField]="signalForm.administrativeAreaLevel3Id"
            [itemToString]="administrativeAreaLevel3ItemToString"
          >
            <hlm-select-trigger
              class="w-full"
              buttonId="administrativeAreaLevel3Id"
            >
              <hlm-select-value placeholder="{{ t('Select') }}" />
            </hlm-select-trigger>
            <hlm-select-content *hlmSelectPortal>
              @for (option of administrativeAreaLevel3Options(); track option.id) {
                <hlm-select-item [value]="option.id">{{ option.name }}</hlm-select-item>
              }
            </hlm-select-content>
          </hlm-select>
          @for (error of signalForm.administrativeAreaLevel3Id().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-4">
          <label hlmFieldLabel>
            {{ t('business-partner-portal.partner-address.Latitude') }}
          </label>
          <input
            id="latitude"
            type="number"
            [formField]="signalForm.latitude"
            step="0.0000001"
            hlmInput
          />
          @for (error of signalForm.latitude().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-4">
          <label hlmFieldLabel>
            {{ t('business-partner-portal.partner-address.Longitude') }}
          </label>
          <input
            id="longitude"
            type="number"
            [formField]="signalForm.longitude"
            step="0.0000001"
            hlmInput
          />
          @for (error of signalForm.longitude().errors(); track error.kind) {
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
              [formField]="signalForm.isPrimary"
              inputId="isPrimary"
            />
            {{ t('business-partner-portal.partner-address.IsPrimary') }}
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
              [formField]="signalForm.isActive"
              inputId="isActive"
            />
            {{ t('business-partner-portal.partner-address.IsActive') }}
          </label>
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-12">
          <label hlmFieldLabel>
            {{ t('business-partner-portal.partner-address.Notes') }}
          </label>
          <textarea
            id="notes"
            [formField]="signalForm.notes"
            hlmTextarea
          ></textarea>
          @for (error of signalForm.notes().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
      </form>
    </ng-container>
  `,
})
export class PartnerAddressFormEmbedComponent {
  // inputs
  readonly initial = input<BusinessPartnerPortalPartnerAddress | null>(null);
  readonly mode = input.required<'new' | 'edit'>();
  // createOnly (add-create-only-property-semantics): same rationale as the
  // standalone form (see __module_name__-form.component.ts.eta) — `mode`
  // stays the ROUTE/presentation mode, `transportMode` is the mode this
  // save actually travels as when the two diverge. Optional and always
  // declared (like `mode`): falls back to `mode()` wherever the caller has
  // nothing different to report.
  readonly transportMode = input<'new' | 'edit'>();
  readonly parentValue = input.required<string>();
  // #region AI customizations — parent partner tenantId (D5/D6)
  // `partner-address` has `hasTenant: false` but a required `tenantId`: a new address
  // takes the parent business-partner's OWN tenant, never the partner's id.
  readonly parentTenantId = input<string>('');
  // #endregion AI customizations

  // outputs
  readonly save = output<BusinessPartnerPortalPartnerAddress>();
  readonly cancel = output<void>();
  readonly countryOptions = input<CommonCountry[]>([]);
  readonly administrativeAreaLevel1Options = input<CommonAdministrativeAreaLevel1[]>([]);
  readonly administrativeAreaLevel2Options = input<CommonAdministrativeAreaLevel2[]>([]);
  readonly administrativeAreaLevel3Options = input<CommonAdministrativeAreaLevel3[]>([]);

  protected readonly countryItemToString = itemLabelOf(this.countryOptions);
  protected readonly administrativeAreaLevel1ItemToString = itemLabelOf(
    this.administrativeAreaLevel1Options,
  );
  protected readonly administrativeAreaLevel2ItemToString = itemLabelOf(
    this.administrativeAreaLevel2Options,
  );
  protected readonly administrativeAreaLevel3ItemToString = itemLabelOf(
    this.administrativeAreaLevel3Options,
  );

  // form
  protected readonly model = linkedSignal<{
    id: string | null;
    externalId: string;
    businessPartnerId: string | null;
    type: string | null;
    label: string;
    addressLine1: string;
    addressLine2: string;
    city: string;
    postalCode: string;
    countryId: string | null;
    administrativeAreaLevel1Id: string | null;
    administrativeAreaLevel2Id: string | null;
    administrativeAreaLevel3Id: string | null;
    latitude: number | null;
    longitude: number | null;
    isPrimary: boolean;
    isActive: boolean;
    notes: string;
  }>(() => {
    const init = this.initial();
    return {
      id: init?.id ?? null,
      externalId: init?.externalId ?? '',
      businessPartnerId: init?.businessPartnerId ?? null,
      type: init?.type ?? null,
      label: init?.label ?? '',
      addressLine1: init?.addressLine1 ?? '',
      addressLine2: init?.addressLine2 ?? '',
      city: init?.city ?? '',
      postalCode: init?.postalCode ?? '',
      countryId: init?.countryId ?? null,
      administrativeAreaLevel1Id: init?.administrativeAreaLevel1Id ?? null,
      administrativeAreaLevel2Id: init?.administrativeAreaLevel2Id ?? null,
      administrativeAreaLevel3Id: init?.administrativeAreaLevel3Id ?? null,
      latitude: init?.latitude ?? null,
      longitude: init?.longitude ?? null,
      isPrimary: init?.isPrimary ?? false,
      isActive: init?.isActive ?? true,
      notes: init?.notes ?? '',
    };
  });

  readonly signalForm = form(this.model, (path) => {
    maxLength(path.externalId, 64);
    required(path.type);
    maxLength(path.label, 128);
    required(path.addressLine1);
    maxLength(path.addressLine1, 255);
    maxLength(path.addressLine2, 255);
    required(path.city);
    maxLength(path.city, 128);
    maxLength(path.postalCode, 64);
    required(path.countryId);
  });

  submit(): void {
    // Signal Forms `submit()` marks every field touched and runs the action
    // only when the form is valid. The parent FK is injected here because it is
    // not part of the embedded form model.
    submit(this.signalForm, async () => {
      /* #region AI customizations — parent FKs (D5/D6) */
      // For a NEW address the parent FKs are not in the model — source them from the
      // host business-partner. Edit mode keeps the already-hydrated model values.
      const payload: Record<string, unknown> = { ...this.model() };
      if (this.mode() === 'new') {
        payload['businessPartnerId'] = this.parentValue();
        payload['tenantId'] = this.parentTenantId();
      }
      this.save.emit(payload as unknown as BusinessPartnerPortalPartnerAddress);
      /* #endregion AI customizations */
    });
  }
}
