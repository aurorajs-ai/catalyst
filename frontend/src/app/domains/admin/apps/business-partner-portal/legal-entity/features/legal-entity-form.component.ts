/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/legal-entity.module.yaml
 */
import { Component, computed, inject, input, linkedSignal, output, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { applyEach, form, FormField, maxLength, required, submit } from '@angular/forms/signals';
import {
  AsyncSearchSelect,
  buildCustomFieldCaptureModel,
  buildCustomFieldSubmission,
  customFieldCaptureEntrySchema,
  CustomFieldCaptureForm,
  CustomFieldCatalogService,
  customFieldGroupHasErrors,
  itemLabelOf,
  mergeCustomFieldCaptureModel,
  orderCustomFieldGroups,
  ToOptionsPipe,
  ValidationMessagePipe,
  type CustomFieldCaptureValue,
} from '@aurora';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideInfo } from '@ng-icons/lucide';
import { HlmCardImports } from '@spartan-ng/helm/card';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmSelectImports } from '@spartan-ng/helm/select';
import { HlmSwitchImports } from '@spartan-ng/helm/switch';
import { HlmTabsImports } from '@spartan-ng/helm/tabs';
import { HlmTooltipImports } from '@spartan-ng/helm/tooltip';
import {
  type BusinessPartnerPortalLegalEntity,
  type CommonAdministrativeAreaLevel1,
  type CommonAdministrativeAreaLevel2,
  type CommonAdministrativeAreaLevel3,
  type CommonCountry,
  type ToolsFileStorage,
  type ToolsMailbox,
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
    AsyncSearchSelect,
    ToOptionsPipe,
    HlmTabsImports,
    HlmCardImports,
    CustomFieldCaptureForm,
    HlmTooltipImports,
    NgIcon,
  ],
  providers: [provideTranslocoScope('business-partner-portal'), provideIcons({ lucideInfo })],
  template: `
    <ng-container *transloco="let t; scope: 'business-partner-portal'">
      <div
        [tab]="activeTab()"
        hlmTabs
        (tabActivated)="activeTab.set($event)"
      >
        <hlm-tabs-list class="w-full">
          <button
            type="button"
            hlmTabsTrigger="detail"
          >
            {{ t('business-partner-portal.legal-entity.Detail') }}
            @if (detailHasErrors()) {
              <span class="text-destructive ml-1">!</span>
            }
          </button>
          @if (mode() === 'edit') {
            <button
              type="button"
              hlmTabsTrigger="contacts"
            >
              {{ t('business-partner-portal.legal-entity.Contacts') }}
            </button>
          }
          @if (mode() === 'edit') {
            <button
              type="button"
              hlmTabsTrigger="businessPartners"
            >
              {{ t('business-partner-portal.legal-entity.BusinessPartners') }}
            </button>
          }
          @if (mode() === 'edit') {
            <button
              type="button"
              hlmTabsTrigger="extractionFields"
            >
              {{ t('business-partner-portal.legal-entity.ExtractionFields') }}
            </button>
          }
          @for (group of customFieldTabGroups(); track group.groupId) {
            <button
              type="button"
              [hlmTabsTrigger]="group.groupId"
            >
              @if (group.icon) {
                <img
                  alt=""
                  class="mr-1 inline-block size-4 align-text-bottom"
                  [src]="group.icon"
                />
              }
              {{ group.label }}
              @if (customFieldGroupTabIdsWithErrors().has(group.groupId)) {
                <span class="text-destructive ml-1">!</span>
              }
            </button>
          }
        </hlm-tabs-list>
        <form
          id="legal-entity-form"
          novalidate
          (submit)="$event.preventDefault(); submit()"
        >
          <div hlmTabsContent="detail">
            <section hlmCard>
              <div hlmCardHeader>
                <h3 hlmCardTitle>{{ t('business-partner-portal.legal-entity.Detail') }}</h3>
                <p hlmCardDescription>
                  {{ t('business-partner-portal.legal-entity.DetailDescription') }}
                </p>
              </div>
              <div hlmCardContent>
                <div class="grid grid-cols-1 gap-x-4 gap-y-5 md:grid-cols-12">
                  <h4 class="col-span-full text-sm font-semibold">
                    {{ t('business-partner-portal.legal-entity.Identification') }}
                  </h4>
                  <hlm-field class="col-span-12 md:col-span-4">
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
                  <hlm-field class="col-span-12 md:col-span-4">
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
                  <hlm-field class="col-span-12 md:col-span-4">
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
                  <hlm-field-separator class="col-span-full" />
                  <h4 class="col-span-full text-sm font-semibold">
                    {{ t('business-partner-portal.legal-entity.Address') }}
                  </h4>
                  <hlm-field class="col-span-12 md:col-span-6">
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
                  <hlm-field class="col-span-12 md:col-span-6">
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
                  <hlm-field class="col-span-12 md:col-span-4">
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
                    @for (
                      error of signalForm.administrativeAreaLevel1Id().errors();
                      track error.kind
                    ) {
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
                    @for (
                      error of signalForm.administrativeAreaLevel2Id().errors();
                      track error.kind
                    ) {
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
                    @for (
                      error of signalForm.administrativeAreaLevel3Id().errors();
                      track error.kind
                    ) {
                      <hlm-field-error [validator]="error.kind">
                        {{ error | validationMessage }}
                      </hlm-field-error>
                    }
                  </hlm-field>

                  <hlm-field class="col-span-12 md:col-span-4">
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
                  <hlm-field class="col-span-12 md:col-span-4">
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
                  <hlm-field-separator class="col-span-full" />
                  <h4 class="col-span-full text-sm font-semibold">
                    {{ t('business-partner-portal.legal-entity.Configuration') }}
                  </h4>
                  <hlm-field class="col-span-12 md:col-span-6">
                    <label hlmFieldLabel>
                      {{ t('business-partner-portal.legal-entity.MailboxId') }}
                    </label>
                    <au-async-search-select
                      [inputId]="'mailboxId'"
                      [formField]="signalForm.mailboxId"
                      [options]="mailboxOptions() | toOptions: '{name} - {address}'"
                      [loading]="mailboxLoading()"
                      [placeholder]="t('Select')"
                      [emptyMessage]="t('NoResults')"
                      (searchChange)="mailboxSearch.emit($event)"
                      (loadMore)="mailboxLoadMore.emit()"
                    />
                    @for (error of signalForm.mailboxId().errors(); track error.kind) {
                      <hlm-field-error [validator]="error.kind">
                        {{ error | validationMessage }}
                      </hlm-field-error>
                    }
                  </hlm-field>

                  <hlm-field class="col-span-12 md:col-span-6">
                    <label hlmFieldLabel>
                      {{ t('business-partner-portal.legal-entity.ArchiveFileStorageId') }}
                    </label>
                    <au-async-search-select
                      [inputId]="'archiveFileStorageId'"
                      [formField]="signalForm.archiveFileStorageId"
                      [options]="archiveFileStorageOptions() | toOptions: '{name}'"
                      [loading]="archiveFileStorageLoading()"
                      [placeholder]="t('Select')"
                      [emptyMessage]="t('NoResults')"
                      (searchChange)="archiveFileStorageSearch.emit($event)"
                      (loadMore)="archiveFileStorageLoadMore.emit()"
                    />
                    @for (error of signalForm.archiveFileStorageId().errors(); track error.kind) {
                      <hlm-field-error [validator]="error.kind">
                        {{ error | validationMessage }}
                      </hlm-field-error>
                    }
                  </hlm-field>

                  <hlm-field class="col-span-12 pt-9 md:col-span-6">
                    <!-- No 'for' on the label: hlm-switch registers the BrnLabelable that BrnLabel
                         reads for [attr.for], and the label also wraps the switch so BrnSwitch finds
                         it via closest(label). A static 'for' would WIN over that binding and could
                         then disagree with the id the switch really renders. -->
                    <!-- has-data-checked:bg-transparent cancels the tint that HlmFieldLabel paints
                         when a checkable control inside it is on. Spartan means that as a card
                         affordance; a switch row does not want it. Neutralized here instead of in
                         the vendored directive, so a Spartan update cannot silently bring it back. -->
                    <div class="flex items-center gap-1">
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
                      <ng-template #sendWithUnmatchedTaxesHelp>
                        {{ t('business-partner-portal.legal-entity.SendWithUnmatchedTaxesHint') }}
                      </ng-template>
                      <span
                        tabindex="0"
                        role="button"
                        class="text-muted-foreground inline-flex cursor-help"
                        [attr.aria-label]="
                          t('business-partner-portal.legal-entity.SendWithUnmatchedTaxesHint')
                        "
                        [hlmTooltip]="sendWithUnmatchedTaxesHelp"
                      >
                        <ng-icon
                          name="lucideInfo"
                          class="text-[length:--spacing(3.5)]"
                        />
                      </span>
                    </div>
                  </hlm-field>

                  <hlm-field class="col-span-12 pt-9 md:col-span-6">
                    <!-- No 'for' on the label: hlm-switch registers the BrnLabelable that BrnLabel
                         reads for [attr.for], and the label also wraps the switch so BrnSwitch finds
                         it via closest(label). A static 'for' would WIN over that binding and could
                         then disagree with the id the switch really renders. -->
                    <!-- has-data-checked:bg-transparent cancels the tint that HlmFieldLabel paints
                         when a checkable control inside it is on. Spartan means that as a card
                         affordance; a switch row does not want it. Neutralized here instead of in
                         the vendored directive, so a Spartan update cannot silently bring it back. -->
                    <div class="flex items-center gap-1">
                      <label
                        class="flex items-center has-data-checked:bg-transparent dark:has-data-checked:bg-transparent"
                        hlmFieldLabel
                      >
                        <hlm-switch
                          class="mr-2"
                          [formField]="signalForm.sendWithAmbiguousTaxes"
                          inputId="sendWithAmbiguousTaxes"
                        />
                        {{ t('business-partner-portal.legal-entity.SendWithAmbiguousTaxes') }}
                      </label>
                      <ng-template #sendWithAmbiguousTaxesHelp>
                        {{ t('business-partner-portal.legal-entity.SendWithAmbiguousTaxesHint') }}
                      </ng-template>
                      <span
                        tabindex="0"
                        role="button"
                        class="text-muted-foreground inline-flex cursor-help"
                        [attr.aria-label]="
                          t('business-partner-portal.legal-entity.SendWithAmbiguousTaxesHint')
                        "
                        [hlmTooltip]="sendWithAmbiguousTaxesHelp"
                      >
                        <ng-icon
                          name="lucideInfo"
                          class="text-[length:--spacing(3.5)]"
                        />
                      </span>
                    </div>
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
                  <hlm-field class="col-span-12 pt-9 md:col-span-4">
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
                </div>
                <au-custom-field-capture-form
                  [fields]="signalForm.customFieldValues"
                  [groups]="customFieldSectionGroups()"
                />
              </div>
            </section>
          </div>
          @for (group of customFieldTabGroups(); track group.groupId) {
            <div [hlmTabsContent]="group.groupId">
              <section hlmCard>
                <div hlmCardHeader>
                  <h3
                    class="flex items-center gap-2"
                    hlmCardTitle
                  >
                    @if (group.icon) {
                      <img
                        alt=""
                        class="size-4"
                        [src]="group.icon"
                      />
                    }
                    {{ group.label }}
                  </h3>
                </div>
                <div hlmCardContent>
                  <au-custom-field-capture-form
                    [fields]="signalForm.customFieldValues"
                    [groups]="[group]"
                    [showGroupHeader]="false"
                  />
                </div>
              </section>
            </div>
          }
        </form>
        @if (mode() === 'edit') {
          <div hlmTabsContent="contacts">
            <ng-content select="[auFormTab=contacts]" />
          </div>
        }
        @if (mode() === 'edit') {
          <div hlmTabsContent="businessPartners">
            <ng-content select="[auFormTab=businessPartners]" />
          </div>
        }
        @if (mode() === 'edit') {
          <div hlmTabsContent="extractionFields">
            <ng-content select="[auFormTab=extractionFields]" />
          </div>
        }
      </div>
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
  readonly mailboxSearch = output<string>();
  readonly mailboxLoadMore = output<void>();
  readonly archiveFileStorageSearch = output<string>();
  readonly archiveFileStorageLoadMore = output<void>();
  readonly countryOptions = input<CommonCountry[]>([]);
  readonly administrativeAreaLevel1Options = input<CommonAdministrativeAreaLevel1[]>([]);
  readonly administrativeAreaLevel2Options = input<CommonAdministrativeAreaLevel2[]>([]);
  readonly administrativeAreaLevel3Options = input<CommonAdministrativeAreaLevel3[]>([]);
  readonly mailboxOptions = input<ToolsMailbox[]>([]);
  readonly mailboxLoading = input<boolean>(false);
  readonly archiveFileStorageOptions = input<ToolsFileStorage[]>([]);
  readonly archiveFileStorageLoading = input<boolean>(false);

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

  // custom fields (migrate-custom-field-capture-to-signal-forms, D1-D4)
  private readonly customFieldCatalogService = inject(CustomFieldCatalogService);
  private readonly customFieldCatalog = toSignal(
    this.customFieldCatalogService.fetch('BusinessPartnerPortalLegalEntity'),
    {
      initialValue: { groups: [] },
    },
  );
  protected readonly customFieldGroups = computed(() =>
    orderCustomFieldGroups(this.customFieldCatalog().groups),
  );
  // The GraphQL-codegen'd read type for the nullable-list relation
  // (`[<Aggregate>CustomFieldValue]`) is `Maybe<T>[]` — individual elements
  // may be null, not only the list itself — the value must be filtered
  // before it feeds `buildCustomFieldCaptureModel`.
  protected readonly customFieldValuesInitial = computed(() =>
    (this.initial()?.customFieldValues ?? []).filter(
      (value): value is NonNullable<typeof value> => value != null,
    ),
  );
  /* add-encrypted-custom-field-type, design.md D6: the persisted rows still arrive for an
     ENCRYPTED definition (only the value column is masked) — a required ENCRYPTED with an
     already-persisted row counts as answered without re-typing it. */
  protected readonly customFieldPersistedDefinitionIds = computed(
    () => new Set(this.customFieldValuesInitial().map((value) => value.definitionId)),
  );
  /* D1: the entry schema (applyEach, below) and D3's buildCustomFieldSubmission
     both read the current catalog off signals — a late-arriving or changed
     catalog re-evaluates without rebuilding the form (AC#2). */
  private readonly customFieldDefinitions = computed(() =>
    this.customFieldGroups().flatMap((group) => group.definitions),
  );
  private readonly customFieldDefinitionsById = computed(
    () =>
      new Map(
        this.customFieldDefinitions().map((definition) => [definition.definitionId, definition]),
      ),
  );
  /* D4: the value every `customFieldValues` field is seeded FROM for the
     current catalog. Feeds both the model seed (below) and D3's
     "differs from seed" comparison in buildCustomFieldSubmission. */
  private readonly customFieldSeed = computed(() =>
    buildCustomFieldCaptureModel(this.customFieldDefinitions(), this.customFieldValuesInitial()),
  );

  // form
  protected readonly model = linkedSignal<
    {
      initial: BusinessPartnerPortalLegalEntity | null;
      customFieldSeed: Record<string, CustomFieldCaptureValue>;
    },
    {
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
      mailboxId: string | null;
      archiveFileStorageId: string | null;
      sendWithUnmatchedTaxes: boolean;
      sendWithAmbiguousTaxes: boolean;
      rowAmountTolerance: number | null;
      totalAmountTolerance: number | null;
      isActive: boolean;
      customFieldValues: Record<string, CustomFieldCaptureValue>;
    }
  >({
    source: () => ({
      initial: this.initial(),
      customFieldSeed: this.customFieldSeed(),
    }),
    computation: (source, previous) => {
      if (previous && previous.source.initial === source.initial) {
        return {
          ...previous.value,
          customFieldValues: mergeCustomFieldCaptureModel(
            previous.value.customFieldValues,
            source.customFieldSeed,
          ),
        };
      }
      const init = source.initial;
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
        mailboxId: init?.mailboxId ?? null,
        archiveFileStorageId: init?.archiveFileStorageId ?? null,
        sendWithUnmatchedTaxes: init?.sendWithUnmatchedTaxes ?? false,
        sendWithAmbiguousTaxes: init?.sendWithAmbiguousTaxes ?? false,
        rowAmountTolerance: init?.rowAmountTolerance ?? 0.02,
        totalAmountTolerance: init?.totalAmountTolerance ?? 0.1,
        isActive: init?.isActive ?? true,
        customFieldValues: source.customFieldSeed,
      };
    },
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
    required(path.rowAmountTolerance);
    required(path.totalAmountTolerance);
    applyEach(
      path.customFieldValues,
      customFieldCaptureEntrySchema(
        this.customFieldDefinitionsById,
        this.customFieldPersistedDefinitionIds,
      ),
    );
  });

  readonly activeTab = signal<string>('detail');

  /* Custom-field groups split into "section" groups (rendered under the
     static fields — inside this form's first tab panel when it declares its
     own tabs, or the "main" panel otherwise) and "tab" groups (each rendered
     in its own panel). */
  protected readonly customFieldSectionGroups = computed(() =>
    this.customFieldGroups().filter((group) => !group.isTab),
  );
  protected readonly customFieldTabGroups = computed(() =>
    this.customFieldGroups().filter((group) => group.isTab === true),
  );
  protected readonly customFieldGroupTabIdsWithErrors = computed(() => {
    const withErrors = this.customFieldTabGroups().filter((group) =>
      customFieldGroupHasErrors(group, this.signalForm.customFieldValues),
    );
    return new Set(withErrors.map((group) => group.groupId));
  });
  protected readonly detailHasErrors = computed<boolean>(() => {
    const states = [
      this.signalForm.code(),
      this.signalForm.externalId(),
      this.signalForm.tin(),
      this.signalForm.name(),
      this.signalForm.registrationNumber(),
      this.signalForm.legalName(),
      this.signalForm.addressLine1(),
      this.signalForm.addressLine2(),
      this.signalForm.countryId(),
      this.signalForm.administrativeAreaLevel1Id(),
      this.signalForm.administrativeAreaLevel2Id(),
      this.signalForm.administrativeAreaLevel3Id(),
      this.signalForm.city(),
      this.signalForm.postalCode(),
      this.signalForm.mailboxId(),
      this.signalForm.archiveFileStorageId(),
      this.signalForm.sendWithUnmatchedTaxes(),
      this.signalForm.sendWithAmbiguousTaxes(),
      this.signalForm.rowAmountTolerance(),
      this.signalForm.totalAmountTolerance(),
      this.signalForm.isActive(),
    ];
    return (
      states.some((s) => s.invalid() && s.touched()) ||
      this.customFieldSectionGroups().some((group) =>
        customFieldGroupHasErrors(group, this.signalForm.customFieldValues),
      )
    );
  });

  submit(): void {
    submit(this.signalForm, async () => {
      const { customFieldValues, ...modelRest } = this.model();
      this.save.emit({
        ...modelRest,
        customFieldValues: buildCustomFieldSubmission(
          this.customFieldDefinitions(),
          customFieldValues,
          this.customFieldSeed(),
        ),
      } as unknown as BusinessPartnerPortalLegalEntity);
    });
    const firstErroredTab = this.findFirstTabWithErrors();
    if (firstErroredTab !== null) this.activeTab.set(firstErroredTab);
  }

  private findFirstTabWithErrors(): string | null {
    const tabs: Array<[string, () => boolean]> = [['detail', () => this.detailHasErrors()]];
    for (const group of this.customFieldTabGroups()) {
      tabs.push([group.groupId, () => this.customFieldGroupTabIdsWithErrors().has(group.groupId)]);
    }
    return tabs.find(([, has]) => has())?.[0] ?? null;
  }
}
