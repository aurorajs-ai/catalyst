/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/legal-entity.aurora.yaml
 */
import { Component, input, linkedSignal, output } from '@angular/core';
import { form, FormField, maxLength, required, submit } from '@angular/forms/signals';
import { AuroraPasswordInput, itemLabelOf, ValidationMessagePipe } from '@aurora';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmSelectImports } from '@spartan-ng/helm/select';
import { HlmSwitchImports } from '@spartan-ng/helm/switch';
import {
  type BusinessPartnerPortalLegalEntity,
  type CommonAdministrativeAreaLevel1,
  type CommonAdministrativeAreaLevel2,
  type CommonAdministrativeAreaLevel3,
  type CommonCountry,
} from '@src/src/app/aurora.types';

@Component({
  selector: 'au-legal-entity-form',
  imports: [
    FormField,
    TranslocoDirective,
    ValidationMessagePipe,
    HlmFieldImports,
    HlmInputImports,
    HlmSwitchImports,
    HlmSelectImports,
    AuroraPasswordInput,
  ],
  providers: [provideTranslocoScope('business-partner-portal')],
  template: `
    <ng-container *transloco="let t; scope: 'business-partner-portal'">
      <form
        id="legal-entity-form"
        class="grid grid-cols-1 gap-x-4 gap-y-5 md:grid-cols-12"
        novalidate
        (submit)="$event.preventDefault(); submit()"
      >
        <hlm-field class="col-span-12 md:col-span-6">
          <label hlmFieldLabel>
            {{ t('business-partner-portal.legal-entity.Code') }}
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
        <hlm-field class="col-span-12 md:col-span-6">
          <label hlmFieldLabel>
            {{ t('business-partner-portal.legal-entity.ExternalId') }}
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
        <hlm-field class="col-span-12 md:col-span-12">
          <label hlmFieldLabel>
            {{ t('business-partner-portal.legal-entity.Name') }}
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
            {{ t('business-partner-portal.legal-entity.LegalName') }}
          </label>
          <input
            id="legalName"
            [formField]="signalForm.legalName"
            hlmInput
          />
          @for (error of signalForm.legalName().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-6">
          <label hlmFieldLabel>
            {{ t('business-partner-portal.legal-entity.Tin') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <input
            id="tin"
            aria-required="true"
            [formField]="signalForm.tin"
            hlmInput
          />
          @for (error of signalForm.tin().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-6">
          <label hlmFieldLabel>
            {{ t('business-partner-portal.legal-entity.RegistrationNumber') }}
          </label>
          <input
            id="registrationNumber"
            [formField]="signalForm.registrationNumber"
            hlmInput
          />
          @for (error of signalForm.registrationNumber().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-12">
          <label hlmFieldLabel>
            {{ t('business-partner-portal.legal-entity.AddressLine1') }}
          </label>
          <input
            id="addressLine1"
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
            {{ t('business-partner-portal.legal-entity.AddressLine2') }}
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
            {{ t('business-partner-portal.legal-entity.City') }}
          </label>
          <input
            id="city"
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
            {{ t('business-partner-portal.legal-entity.PostalCode') }}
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
        <hlm-field class="col-span-12 md:col-span-6">
          <label hlmFieldLabel>
            {{ t('business-partner-portal.legal-entity.CountryId') }}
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
            {{ t('business-partner-portal.legal-entity.AdministrativeAreaLevel1Id') }}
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
            {{ t('business-partner-portal.legal-entity.AdministrativeAreaLevel2Id') }}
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
            {{ t('business-partner-portal.legal-entity.AdministrativeAreaLevel3Id') }}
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
            {{ t('business-partner-portal.legal-entity.MailboxProvider') }}
          </label>
          <hlm-select [formField]="signalForm.mailboxProvider">
            <hlm-select-trigger
              class="w-full"
              buttonId="mailboxProvider"
            >
              <hlm-select-placeholder>{{ t('Select') }}</hlm-select-placeholder>
              <ng-template
                hlmSelectValueTemplate
                let-value
              >
                {{ t('business-partner-portal.legal-entity.MailboxProvider.' + value) }}
              </ng-template>
            </hlm-select-trigger>
            <hlm-select-content *hlmSelectPortal>
              <hlm-select-item value="MICROSOFT_365">
                {{ t('business-partner-portal.legal-entity.MailboxProvider.MICROSOFT_365') }}
              </hlm-select-item>
              <hlm-select-item value="IMAP">
                {{ t('business-partner-portal.legal-entity.MailboxProvider.IMAP') }}
              </hlm-select-item>
            </hlm-select-content>
          </hlm-select>
          @for (error of signalForm.mailboxProvider().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-8">
          <label hlmFieldLabel>
            {{ t('business-partner-portal.legal-entity.MailboxAddress') }}
          </label>
          <input
            id="mailboxAddress"
            [formField]="signalForm.mailboxAddress"
            hlmInput
          />
          @for (error of signalForm.mailboxAddress().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-12">
          <label hlmFieldLabel>
            {{ t('business-partner-portal.legal-entity.MailboxCredentials') }}
          </label>
          <aurora-password-input
            [inputId]="'mailboxCredentials'"
            [formField]="signalForm.mailboxCredentials"
            [showGenerate]="false"
            [showPasswordLabel]="t('ShowPassword')"
            [hidePasswordLabel]="t('HidePassword')"
          />
          @for (error of signalForm.mailboxCredentials().errors(); track error.kind) {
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
              [formField]="signalForm.sendWithUnmatchedTaxes"
              inputId="sendWithUnmatchedTaxes"
            />
            {{ t('business-partner-portal.legal-entity.SendWithUnmatchedTaxes') }}
          </label>
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-4">
          <label hlmFieldLabel>
            {{ t('business-partner-portal.legal-entity.RowAmountTolerance') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <input
            id="rowAmountTolerance"
            aria-required="true"
            type="number"
            [formField]="signalForm.rowAmountTolerance"
            step="0.01"
            hlmInput
          />
          @for (error of signalForm.rowAmountTolerance().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-4">
          <label hlmFieldLabel>
            {{ t('business-partner-portal.legal-entity.TotalAmountTolerance') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <input
            id="totalAmountTolerance"
            aria-required="true"
            type="number"
            [formField]="signalForm.totalAmountTolerance"
            step="0.01"
            hlmInput
          />
          @for (error of signalForm.totalAmountTolerance().errors(); track error.kind) {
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
            {{ t('business-partner-portal.legal-entity.IsActive') }}
          </label>
        </hlm-field>
      </form>
    </ng-container>
  `,
})
export class LegalEntityFormComponent {
  // inputs
  readonly initial = input<BusinessPartnerPortalLegalEntity | null>(null);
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
  readonly save = output<BusinessPartnerPortalLegalEntity>();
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
    code: string;
    externalId: string;
    name: string;
    legalName: string;
    tin: string;
    registrationNumber: string;
    addressLine1: string;
    addressLine2: string;
    city: string;
    postalCode: string;
    countryId: string | null;
    administrativeAreaLevel1Id: string | null;
    administrativeAreaLevel2Id: string | null;
    administrativeAreaLevel3Id: string | null;
    mailboxProvider: string | null;
    mailboxAddress: string;
    mailboxCredentials: string;
    sendWithUnmatchedTaxes: boolean;
    rowAmountTolerance: number | null;
    totalAmountTolerance: number | null;
    isActive: boolean;
  }>(() => {
    const init = this.initial();
    return {
      id: init?.id ?? null,
      code: init?.code ?? '',
      externalId: init?.externalId ?? '',
      name: init?.name ?? '',
      legalName: init?.legalName ?? '',
      tin: init?.tin ?? '',
      registrationNumber: init?.registrationNumber ?? '',
      addressLine1: init?.addressLine1 ?? '',
      addressLine2: init?.addressLine2 ?? '',
      city: init?.city ?? '',
      postalCode: init?.postalCode ?? '',
      countryId: init?.countryId ?? null,
      administrativeAreaLevel1Id: init?.administrativeAreaLevel1Id ?? null,
      administrativeAreaLevel2Id: init?.administrativeAreaLevel2Id ?? null,
      administrativeAreaLevel3Id: init?.administrativeAreaLevel3Id ?? null,
      mailboxProvider: init?.mailboxProvider ?? null,
      mailboxAddress: init?.mailboxAddress ?? '',
      mailboxCredentials: init?.mailboxCredentials ?? '',
      sendWithUnmatchedTaxes: init?.sendWithUnmatchedTaxes ?? false,
      rowAmountTolerance: init?.rowAmountTolerance ?? 0.02,
      totalAmountTolerance: init?.totalAmountTolerance ?? 0.1,
      isActive: init?.isActive ?? true,
    };
  });

  readonly signalForm = form(this.model, (path) => {
    required(path.code);
    maxLength(path.code, 64);
    maxLength(path.externalId, 64);
    required(path.name);
    maxLength(path.name, 128);
    maxLength(path.legalName, 255);
    required(path.tin);
    maxLength(path.tin, 64);
    maxLength(path.registrationNumber, 64);
    maxLength(path.addressLine1, 255);
    maxLength(path.addressLine2, 255);
    maxLength(path.city, 128);
    maxLength(path.postalCode, 64);
    required(path.countryId);
    maxLength(path.mailboxAddress, 128);
    maxLength(path.mailboxCredentials, 1022);
    required(path.rowAmountTolerance);
    required(path.totalAmountTolerance);
  });

  submit(): void {
    submit(this.signalForm, async () => {
      const payload: Record<string, unknown> = { ...this.model() };
      if ((this.transportMode() ?? this.mode()) === 'edit' && !payload['mailboxCredentials']) {
        delete payload['mailboxCredentials'];
      }
      this.save.emit(payload as unknown as BusinessPartnerPortalLegalEntity);
    });
  }
}
