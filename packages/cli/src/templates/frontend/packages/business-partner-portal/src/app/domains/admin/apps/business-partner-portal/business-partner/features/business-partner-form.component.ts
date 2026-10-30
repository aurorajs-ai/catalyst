/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/business-partner.aurora.yaml
 *
 * #region AI customizations
 * D4 (add-bpp-iam-provisioning, task 4.1): nested `tenant` group
 * ({id, name, code, isActive}) mirroring the legacy form. `business-partner`
 * has NO `name` column — the company name lives on its child `IamTenant`,
 * carried by this group via the backend's `extend input`
 * (business-partner-portal-business-partner-tenant.graphql). `tenant.id` is
 * client-generated (like the aggregate's own `id`); `tenantId` is ALSO set
 * flat from `tenant.id` at submit because the backend keeps it as a required
 * FK validated before the handler body runs.
 * #endregion AI customizations
 */
import { Component, input, linkedSignal, output } from '@angular/core';
import {
  email,
  form,
  FormField,
  maxLength,
  minLength,
  required,
  submit,
} from '@angular/forms/signals';
import { itemLabelOf, SearchSelect, ToOptionsPipe, ValidationMessagePipe } from '@aurora';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmInputGroupImports } from '@spartan-ng/helm/input-group';
import { HlmSelectImports } from '@spartan-ng/helm/select';
import { HlmSwitchImports } from '@spartan-ng/helm/switch';
import {
  type BusinessPartnerPortalBusinessPartner,
  type BusinessPartnerPortalLegalEntity,
  type FiscalPosition,
} from '@src/src/app/aurora.types';

/* #region AI customizations — tenant group model (D4) */
interface BusinessPartnerFormTenant {
  id: string | null;
  name: string;
  code: string;
  isActive: boolean;
}
/* #endregion AI customizations */

interface BusinessPartnerFormModel {
  id: string | null;
  tenantId: string | null;
  /* #region AI customizations */
  tenant: BusinessPartnerFormTenant;
  /* #endregion AI customizations */
  externalId: string;
  type: string[];
  tin: string;
  purchasesFiscalPositionId: string | null;
  email: string;
  website: string;
  phone: string;
  phoneCountryPrefix: string;
  phoneSanitized: string;
  legalEntityIds: string[];
}

@Component({
  selector: 'au-business-partner-form',
  imports: [
    FormField,
    TranslocoDirective,
    ValidationMessagePipe,
    HlmFieldImports,
    HlmInputGroupImports,
    HlmInputImports,
    HlmSelectImports,
    SearchSelect,
    ToOptionsPipe,
    HlmSwitchImports,
  ],
  providers: [provideTranslocoScope('business-partner-portal')],
  template: `
    <ng-container *transloco="let t; scope: 'business-partner-portal'">
      <form
        id="business-partner-form"
        class="grid grid-cols-1 gap-x-4 gap-y-5 md:grid-cols-12"
        novalidate
        (submit)="$event.preventDefault(); submit()"
      >
        <div class="col-span-12 flex items-center gap-2 border-b pb-2 text-sm font-semibold">
          {{ t('business-partner-portal.business-partner.TenantSectionTitle') }}
        </div>

        <hlm-field class="col-span-12 md:col-span-4">
          <label hlmFieldLabel>
            {{ t('business-partner-portal.business-partner.ExternalId') }}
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
            {{ t('business-partner-portal.business-partner.TenantCode') }}
          </label>
          <input
            id="tenant-code"
            [formField]="signalForm.tenant.code"
            hlmInput
          />
          @for (error of signalForm.tenant.code().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-4">
          <label hlmFieldLabel>
            {{ t('business-partner-portal.business-partner.Type') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <hlm-select-multiple [formField]="signalForm.type">
            <hlm-select-trigger
              aria-required="true"
              class="w-full"
              buttonId="type"
            >
              <hlm-select-placeholder>{{ t('Select') }}</hlm-select-placeholder>
              <ng-template
                hlmSelectValues
                let-values
              >
                <hlm-select-values-content>
                  <span class="truncate">
                    {{ t('business-partner-portal.business-partner.Type.' + values[0]) }}
                  </span>
                  @if (values.length > 1) {
                    <span class="shrink-0">(+{{ values.length - 1 }})</span>
                  }
                </hlm-select-values-content>
              </ng-template>
            </hlm-select-trigger>
            <hlm-select-content *hlmSelectPortal>
              <hlm-select-item value="CUSTOMER">
                {{ t('business-partner-portal.business-partner.Type.CUSTOMER') }}
              </hlm-select-item>
              <hlm-select-item value="SUPPLIER">
                {{ t('business-partner-portal.business-partner.Type.SUPPLIER') }}
              </hlm-select-item>
              <hlm-select-item value="VENDOR">
                {{ t('business-partner-portal.business-partner.Type.VENDOR') }}
              </hlm-select-item>
              <hlm-select-item value="AFFILIATE">
                {{ t('business-partner-portal.business-partner.Type.AFFILIATE') }}
              </hlm-select-item>
              <hlm-select-item value="PARTNER">
                {{ t('business-partner-portal.business-partner.Type.PARTNER') }}
              </hlm-select-item>
              <hlm-select-item value="OTHER">
                {{ t('business-partner-portal.business-partner.Type.OTHER') }}
              </hlm-select-item>
            </hlm-select-content>
          </hlm-select-multiple>
          @for (error of signalForm.type().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-8">
          <label hlmFieldLabel>
            {{ t('business-partner-portal.business-partner.TenantName') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <input
            id="tenant-name"
            aria-required="true"
            [formField]="signalForm.tenant.name"
            hlmInput
          />
          @for (error of signalForm.tenant.name().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-4">
          <label hlmFieldLabel>
            {{ t('business-partner-portal.business-partner.Tin') }}
          </label>
          <input
            id="tin"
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
            {{ t('business-partner-portal.business-partner.PurchasesFiscalPositionId') }}
          </label>
          <au-search-select
            [inputId]="'purchasesFiscalPositionId'"
            [formField]="signalForm.purchasesFiscalPositionId"
            [options]="purchasesFiscalPositionOptions() | toOptions: '{name}'"
            [placeholder]="t('Select')"
            [emptyMessage]="t('NoResults')"
            [showClear]="true"
          />
          @for (error of signalForm.purchasesFiscalPositionId().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <!--
        <hlm-field class="col-span-12 md:col-span-1">
          <label hlmFieldLabel>
            {{ t('business-partner-portal.business-partner.PhoneCountryPrefix') }}
          </label>
          <input
            id="phoneCountryPrefix"
            [formField]="signalForm.phoneCountryPrefix"
            hlmInput
          />
          @for (error of signalForm.phoneCountryPrefix().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-5">
          <label hlmFieldLabel>
            {{ t('business-partner-portal.business-partner.Phone') }}
          </label>
          <input
            id="phone"
            [formField]="signalForm.phone"
            hlmInput
          />
          @for (error of signalForm.phone().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        -->
        <hlm-field class="col-span-12 md:col-span-6">
          <label hlmFieldLabel>
            {{ t('business-partner-portal.business-partner.Email') }}
          </label>
          <input
            id="email"
            [formField]="signalForm.email"
            hlmInput
          />
          @for (error of signalForm.email().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-9">
          <label hlmFieldLabel>
            {{ t('business-partner-portal.business-partner.Website') }}
          </label>
          <hlm-input-group>
            <input
              id="website"
              [formField]="signalForm.website"
              hlmInputGroupInput
            />
            <hlm-input-group-addon>
              <hlm-input-group-text>https://</hlm-input-group-text>
            </hlm-input-group-addon>
          </hlm-input-group>
          @for (error of signalForm.website().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-9">
          <label hlmFieldLabel>
            {{ t('business-partner-portal.business-partner.LegalEntityIds') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <hlm-select-multiple
            [formField]="signalForm.legalEntityIds"
            [itemToString]="legalEntityItemToString"
          >
            <hlm-select-trigger
              aria-required="true"
              class="w-full"
              buttonId="legalEntityIds"
            >
              <hlm-select-placeholder>{{ t('Select') }}</hlm-select-placeholder>
              <ng-template
                hlmSelectValues
                let-values
              >
                <hlm-select-values-content>
                  <span class="truncate">{{ legalEntityItemToString(values[0]) }}</span>
                  @if (values.length > 1) {
                    <span class="shrink-0">(+{{ values.length - 1 }})</span>
                  }
                </hlm-select-values-content>
              </ng-template>
            </hlm-select-trigger>
            <hlm-select-content *hlmSelectPortal>
              @for (option of legalEntityOptions(); track option.id) {
                <hlm-select-item [value]="option.id">{{ option.name }}</hlm-select-item>
              }
            </hlm-select-content>
          </hlm-select-multiple>
          @for (error of signalForm.legalEntityIds().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 pt-9 md:col-span-2">
          <label
            class="flex items-center has-data-checked:bg-transparent dark:has-data-checked:bg-transparent"
            hlmFieldLabel
          >
            <hlm-switch
              class="mr-2"
              [formField]="signalForm.tenant.isActive"
              inputId="tenant-isActive"
            />
            {{ t('business-partner-portal.business-partner.TenantIsActive') }}
          </label>
        </hlm-field>
      </form>
    </ng-container>
  `,
})
export class BusinessPartnerFormComponent {
  // inputs
  readonly initial = input<BusinessPartnerPortalBusinessPartner | null>(null);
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
  readonly save = output<BusinessPartnerPortalBusinessPartner>();
  readonly cancel = output<void>();
  readonly purchasesFiscalPositionOptions = input<FiscalPosition[]>([]);
  readonly legalEntityOptions = input<BusinessPartnerPortalLegalEntity[]>([]);

  protected readonly legalEntityItemToString = itemLabelOf(this.legalEntityOptions);

  // form
  protected readonly model = linkedSignal<BusinessPartnerFormModel>(() => {
    const init = this.initial();
    /* #region AI customizations */
    const tenantInit = (init as BusinessPartnerPortalBusinessPartner & { tenant?: unknown })
      ?.tenant as { id?: string; name?: string; code?: string; isActive?: boolean } | null;
    /* #endregion AI customizations */
    return {
      id: init?.id ?? null,
      tenantId: init?.tenantId ?? null,
      /* #region AI customizations */
      tenant: {
        id: tenantInit?.id ?? null,
        name: tenantInit?.name ?? '',
        code: tenantInit?.code ?? '',
        isActive: tenantInit?.isActive ?? true,
      },
      /* #endregion AI customizations */
      externalId: init?.externalId ?? '',
      type: init?.type ?? [],
      tin: init?.tin ?? '',
      purchasesFiscalPositionId: init?.purchasesFiscalPositionId ?? null,
      email: init?.email ?? '',
      website: init?.website ?? '',
      phone: init?.phone ?? '',
      phoneCountryPrefix: init?.phoneCountryPrefix ?? '',
      phoneSanitized: init?.phoneSanitized ?? '',
      legalEntityIds: (init?.legalEntities ?? []).flatMap((item) => (item?.id ? [item.id] : [])),
    };
  });

  readonly signalForm = form(this.model, (path) => {
    maxLength(path.externalId, 64);
    required(path.type);
    maxLength(path.tin, 64);
    maxLength(path.email, 128);
    email(path.email);
    maxLength(path.website, 1022);
    maxLength(path.phone, 64);
    maxLength(path.phoneCountryPrefix, 4);
    maxLength(path.phoneSanitized, 64);
    required(path.legalEntityIds);
    minLength(path.legalEntityIds, 1);

    /* #region AI customizations — tenant group validators (D4) */
    required(path.tenant.name);
    maxLength(path.tenant.name, 128);
    maxLength(path.tenant.code, 64);
    /* #endregion AI customizations */
  });

  submit(): void {
    submit(this.signalForm, async () => {
      /* #region AI customizations — tenant.id generation + flat tenantId mirror (D4) */
      const snapshot = this.model();
      const raw: BusinessPartnerFormModel = {
        ...snapshot,
        tenant: { ...snapshot.tenant },
      };

      if (this.mode() === 'new') {
        if (!raw.id) raw.id = crypto.randomUUID();
        if (!raw.tenant.id) raw.tenant.id = crypto.randomUUID();
      }

      // The backend's create/update input keeps `tenantId` as a required flat FK
      // (validated before the handler body runs) even though the atomic `tenant`
      // group is what actually seeds/syncs the IamTenant — send both, in sync.
      raw.tenantId = raw.tenant.id;

      this.save.emit(raw as unknown as BusinessPartnerPortalBusinessPartner);
      /* #endregion AI customizations */
    });
  }
}
