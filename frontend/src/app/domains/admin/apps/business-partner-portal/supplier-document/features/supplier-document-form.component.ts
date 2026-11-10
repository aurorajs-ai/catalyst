/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/supplier-document.module.yaml
 */
import { Component, effect, input, linkedSignal, output, signal } from '@angular/core';
import {
  disabled,
  form,
  FormField,
  maxLength,
  minLength,
  required,
  submit,
} from '@angular/forms/signals';
import {
  DatePicker,
  DateTimePicker,
  itemLabelOf,
  SearchSelect,
  ToOptionsPipe,
  ValidationMessagePipe,
} from '@aurora';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmSelectImports } from '@spartan-ng/helm/select';
import { HlmSwitchImports } from '@spartan-ng/helm/switch';
import { HlmTextareaImports } from '@spartan-ng/helm/textarea';
import {
  type BusinessPartnerPortalBusinessPartner,
  type BusinessPartnerPortalLegalEntity,
  type BusinessPartnerPortalPurchaseInvoiceHeader,
  type BusinessPartnerPortalSupplierDocument,
} from '@src/src/app/aurora.types';

@Component({
  selector: 'au-supplier-document-form',
  imports: [
    FormField,
    TranslocoDirective,
    ValidationMessagePipe,
    HlmFieldImports,
    HlmInputImports,
    HlmTextareaImports,
    HlmSwitchImports,
    HlmSelectImports,
    DatePicker,
    DateTimePicker,
    SearchSelect,
    ToOptionsPipe,
  ],
  providers: [provideTranslocoScope('business-partner-portal')],
  template: `
    <ng-container *transloco="let t; scope: 'business-partner-portal'">
      <form
        id="supplier-document-form"
        class="grid grid-cols-1 gap-x-4 gap-y-5 md:grid-cols-12"
        novalidate
        (submit)="$event.preventDefault(); submit()"
      >
        <hlm-field class="col-span-12 md:col-span-4">
          <label hlmFieldLabel>
            {{ t('business-partner-portal.supplier-document.BusinessPartnerId') }}
          </label>
          <au-search-select
            [inputId]="'businessPartnerId'"
            [formField]="signalForm.businessPartnerId"
            [options]="businessPartnerOptions() | toOptions: '{tin}'"
            [placeholder]="t('Select')"
            [emptyMessage]="t('NoResults')"
          />
          @for (error of signalForm.businessPartnerId().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-4">
          <label hlmFieldLabel>
            {{ t('business-partner-portal.supplier-document.LegalEntityId') }}
          </label>
          <hlm-select
            [formField]="signalForm.legalEntityId"
            [itemToString]="legalEntityItemToString"
          >
            <hlm-select-trigger
              class="w-full"
              buttonId="legalEntityId"
            >
              <hlm-select-value placeholder="{{ t('Select') }}" />
            </hlm-select-trigger>
            <hlm-select-content *hlmSelectPortal>
              @for (option of legalEntityOptions(); track option.id) {
                <hlm-select-item [value]="option.id">{{ option.name }}</hlm-select-item>
              }
            </hlm-select-content>
          </hlm-select>
          @for (error of signalForm.legalEntityId().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-4">
          <label hlmFieldLabel>
            {{ t('business-partner-portal.supplier-document.ReceptionChannel') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <hlm-select [formField]="signalForm.receptionChannel">
            <hlm-select-trigger
              aria-required="true"
              class="w-full"
              buttonId="receptionChannel"
            >
              <hlm-select-placeholder>{{ t('Select') }}</hlm-select-placeholder>
              <ng-template
                hlmSelectValueTemplate
                let-value
              >
                {{ t('business-partner-portal.supplier-document.ReceptionChannel.' + value) }}
              </ng-template>
            </hlm-select-trigger>
            <hlm-select-content *hlmSelectPortal>
              <hlm-select-item value="EMAIL">
                {{ t('business-partner-portal.supplier-document.ReceptionChannel.EMAIL') }}
              </hlm-select-item>
              <hlm-select-item value="MANUAL">
                {{ t('business-partner-portal.supplier-document.ReceptionChannel.MANUAL') }}
              </hlm-select-item>
              <hlm-select-item value="PORTAL">
                {{ t('business-partner-portal.supplier-document.ReceptionChannel.PORTAL') }}
              </hlm-select-item>
            </hlm-select-content>
          </hlm-select>
          @for (error of signalForm.receptionChannel().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-6">
          <label hlmFieldLabel>
            {{ t('business-partner-portal.supplier-document.DocumentNumber') }}
          </label>
          <input
            id="documentNumber"
            [formField]="signalForm.documentNumber"
            hlmInput
          />
          @for (error of signalForm.documentNumber().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-3">
          <label hlmFieldLabel>
            {{ t('business-partner-portal.supplier-document.DocumentType') }}
          </label>
          <hlm-select [formField]="signalForm.documentType">
            <hlm-select-trigger
              class="w-full"
              buttonId="documentType"
            >
              <hlm-select-placeholder>{{ t('Select') }}</hlm-select-placeholder>
              <ng-template
                hlmSelectValueTemplate
                let-value
              >
                {{ t('business-partner-portal.supplier-document.DocumentType.' + value) }}
              </ng-template>
            </hlm-select-trigger>
            <hlm-select-content *hlmSelectPortal>
              <hlm-select-item value="INVOICE">
                {{ t('business-partner-portal.supplier-document.DocumentType.INVOICE') }}
              </hlm-select-item>
              <hlm-select-item value="CREDIT_NOTE">
                {{ t('business-partner-portal.supplier-document.DocumentType.CREDIT_NOTE') }}
              </hlm-select-item>
              <hlm-select-item value="DEBIT_NOTE">
                {{ t('business-partner-portal.supplier-document.DocumentType.DEBIT_NOTE') }}
              </hlm-select-item>
              <hlm-select-item value="PROFORMA">
                {{ t('business-partner-portal.supplier-document.DocumentType.PROFORMA') }}
              </hlm-select-item>
              <hlm-select-item value="OTHER">
                {{ t('business-partner-portal.supplier-document.DocumentType.OTHER') }}
              </hlm-select-item>
            </hlm-select-content>
          </hlm-select>
          @for (error of signalForm.documentType().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-4">
          <label hlmFieldLabel>
            {{ t('business-partner-portal.supplier-document.Status') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <hlm-select [formField]="signalForm.status">
            <hlm-select-trigger
              aria-required="true"
              class="w-full"
              buttonId="status"
            >
              <hlm-select-placeholder>{{ t('Select') }}</hlm-select-placeholder>
              <ng-template
                hlmSelectValueTemplate
                let-value
              >
                {{ t('business-partner-portal.supplier-document.Status.' + value) }}
              </ng-template>
            </hlm-select-trigger>
            <hlm-select-content *hlmSelectPortal>
              <hlm-select-item value="PENDING_UPLOAD">
                {{ t('business-partner-portal.supplier-document.Status.PENDING_UPLOAD') }}
              </hlm-select-item>
              <hlm-select-item value="UPLOADED">
                {{ t('business-partner-portal.supplier-document.Status.UPLOADED') }}
              </hlm-select-item>
              <hlm-select-item value="VALIDATED">
                {{ t('business-partner-portal.supplier-document.Status.VALIDATED') }}
              </hlm-select-item>
              <hlm-select-item value="SENT_FOR_PROCESSING">
                {{ t('business-partner-portal.supplier-document.Status.SENT_FOR_PROCESSING') }}
              </hlm-select-item>
              <hlm-select-item value="PROCESSING">
                {{ t('business-partner-portal.supplier-document.Status.PROCESSING') }}
              </hlm-select-item>
              <hlm-select-item value="PROCESSED">
                {{ t('business-partner-portal.supplier-document.Status.PROCESSED') }}
              </hlm-select-item>
              <hlm-select-item value="ERROR">
                {{ t('business-partner-portal.supplier-document.Status.ERROR') }}
              </hlm-select-item>
              <hlm-select-item value="REJECTED">
                {{ t('business-partner-portal.supplier-document.Status.REJECTED') }}
              </hlm-select-item>
              <hlm-select-item value="DISCARDED">
                {{ t('business-partner-portal.supplier-document.Status.DISCARDED') }}
              </hlm-select-item>
            </hlm-select-content>
          </hlm-select>
          @for (error of signalForm.status().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-3">
          <label hlmFieldLabel>
            {{ t('business-partner-portal.supplier-document.Classification') }}
          </label>
          <hlm-select [formField]="signalForm.classification">
            <hlm-select-trigger
              class="w-full"
              buttonId="classification"
            >
              <hlm-select-placeholder>{{ t('Select') }}</hlm-select-placeholder>
              <ng-template
                hlmSelectValueTemplate
                let-value
              >
                {{ t('business-partner-portal.supplier-document.Classification.' + value) }}
              </ng-template>
            </hlm-select-trigger>
            <hlm-select-content *hlmSelectPortal>
              <hlm-select-item value="INVOICE">
                {{ t('business-partner-portal.supplier-document.Classification.INVOICE') }}
              </hlm-select-item>
              <hlm-select-item value="DOUBTFUL">
                {{ t('business-partner-portal.supplier-document.Classification.DOUBTFUL') }}
              </hlm-select-item>
              <hlm-select-item value="NOT_INVOICE">
                {{ t('business-partner-portal.supplier-document.Classification.NOT_INVOICE') }}
              </hlm-select-item>
            </hlm-select-content>
          </hlm-select>
          @for (error of signalForm.classification().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-6">
          <label hlmFieldLabel>
            {{ t('business-partner-portal.supplier-document.FileHash') }}
          </label>
          <input
            id="fileHash"
            [formField]="signalForm.fileHash"
            hlmInput
          />
          @for (error of signalForm.fileHash().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-6">
          <label hlmFieldLabel>
            {{ t('business-partner-portal.supplier-document.SupplierInvoiceNumber') }}
          </label>
          <input
            id="supplierInvoiceNumber"
            [formField]="signalForm.supplierInvoiceNumber"
            hlmInput
          />
          @for (error of signalForm.supplierInvoiceNumber().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-3">
          <label hlmFieldLabel>
            {{ t('business-partner-portal.supplier-document.SupplierInvoiceDate') }}
          </label>
          <au-date-picker
            [formField]="signalForm.supplierInvoiceDate"
            inputId="supplierInvoiceDate"
          />
          @for (error of signalForm.supplierInvoiceDate().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-4">
          <label hlmFieldLabel>
            {{ t('business-partner-portal.supplier-document.SupplierInvoiceAmount') }}
          </label>
          <input
            id="supplierInvoiceAmount"
            type="number"
            [formField]="signalForm.supplierInvoiceAmount"
            step="0.01"
            hlmInput
          />
          @for (error of signalForm.supplierInvoiceAmount().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-4">
          <label hlmFieldLabel>
            {{ t('business-partner-portal.supplier-document.CurrencyCode') }}
          </label>
          <input
            id="currencyCode"
            [formField]="signalForm.currencyCode"
            hlmInput
          />
          @for (error of signalForm.currencyCode().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-6">
          <label hlmFieldLabel>
            {{ t('business-partner-portal.supplier-document.ExternalDocumentId') }}
          </label>
          <input
            id="externalDocumentId"
            [formField]="signalForm.externalDocumentId"
            hlmInput
          />
          @for (error of signalForm.externalDocumentId().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-4">
          <label hlmFieldLabel>
            {{ t('business-partner-portal.supplier-document.ExternalCompanyCode') }}
          </label>
          <input
            id="externalCompanyCode"
            [formField]="signalForm.externalCompanyCode"
            hlmInput
          />
          @for (error of signalForm.externalCompanyCode().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-6">
          <label hlmFieldLabel>
            {{ t('business-partner-portal.supplier-document.ExternalProcessingStatus') }}
          </label>
          <input
            id="externalProcessingStatus"
            [formField]="signalForm.externalProcessingStatus"
            hlmInput
          />
          @for (error of signalForm.externalProcessingStatus().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-4">
          <label hlmFieldLabel>
            {{ t('business-partner-portal.supplier-document.PurchaseInvoiceHeaderId') }}
          </label>
          <au-search-select
            [inputId]="'purchaseInvoiceHeaderId'"
            [formField]="signalForm.purchaseInvoiceHeaderId"
            [options]="purchaseInvoiceHeaderOptions() | toOptions: '{invoiceNumber}'"
            [placeholder]="t('Select')"
            [emptyMessage]="t('NoResults')"
          />
          @for (error of signalForm.purchaseInvoiceHeaderId().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-4">
          <label hlmFieldLabel>
            {{ t('business-partner-portal.supplier-document.OcrConfidenceScore') }}
          </label>
          <input
            id="ocrConfidenceScore"
            type="number"
            [formField]="signalForm.ocrConfidenceScore"
            step="0.01"
            hlmInput
          />
          @for (error of signalForm.ocrConfidenceScore().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-3">
          <label hlmFieldLabel>
            {{ t('business-partner-portal.supplier-document.SentForProcessingAt') }}
          </label>
          <au-datetime-picker
            [formField]="signalForm.sentForProcessingAt"
            inputId="sentForProcessingAt"
          />
          @for (error of signalForm.sentForProcessingAt().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-3">
          <label hlmFieldLabel>
            {{ t('business-partner-portal.supplier-document.ProcessedAt') }}
          </label>
          <au-datetime-picker
            [formField]="signalForm.processedAt"
            inputId="processedAt"
          />
          @for (error of signalForm.processedAt().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-3">
          <label hlmFieldLabel>
            {{ t('business-partner-portal.supplier-document.LinkedAt') }}
          </label>
          <au-datetime-picker
            [formField]="signalForm.linkedAt"
            inputId="linkedAt"
          />
          @for (error of signalForm.linkedAt().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-6">
          <label hlmFieldLabel>
            {{ t('business-partner-portal.supplier-document.ErrorCode') }}
          </label>
          <input
            id="errorCode"
            [formField]="signalForm.errorCode"
            hlmInput
          />
          @for (error of signalForm.errorCode().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-12">
          <label hlmFieldLabel>
            {{ t('business-partner-portal.supplier-document.ErrorMessage') }}
          </label>
          <textarea
            id="errorMessage"
            [formField]="signalForm.errorMessage"
            hlmTextarea
          ></textarea>
          @for (error of signalForm.errorMessage().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-4">
          <label hlmFieldLabel>
            {{ t('business-partner-portal.supplier-document.RetryCount') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <input
            id="retryCount"
            aria-required="true"
            type="number"
            [formField]="signalForm.retryCount"
            step="1"
            hlmInput
          />
          @for (error of signalForm.retryCount().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-3">
          <label hlmFieldLabel>
            {{ t('business-partner-portal.supplier-document.LastRetryAt') }}
          </label>
          <au-datetime-picker
            [formField]="signalForm.lastRetryAt"
            inputId="lastRetryAt"
          />
          @for (error of signalForm.lastRetryAt().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-12">
          <label hlmFieldLabel>
            {{ t('business-partner-portal.supplier-document.Notes') }}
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
        <hlm-field class="col-span-12 md:col-span-12">
          <label hlmFieldLabel>
            {{ t('business-partner-portal.supplier-document.SupplierNotes') }}
          </label>
          <textarea
            id="supplierNotes"
            [formField]="signalForm.supplierNotes"
            hlmTextarea
          ></textarea>
          @for (error of signalForm.supplierNotes().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>
        <hlm-field class="col-span-12 md:col-span-12">
          <label hlmFieldLabel>
            {{ t('business-partner-portal.supplier-document.RejectionNotes') }}
          </label>
          <textarea
            id="rejectionNotes"
            [formField]="signalForm.rejectionNotes"
            hlmTextarea
          ></textarea>
          @for (error of signalForm.rejectionNotes().errors(); track error.kind) {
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
              [formField]="signalForm.isArchived"
              inputId="isArchived"
            />
            {{ t('business-partner-portal.supplier-document.IsArchived') }}
          </label>
        </hlm-field>
      </form>
    </ng-container>
  `,
})
export class SupplierDocumentFormComponent {
  // inputs
  readonly initial = input<BusinessPartnerPortalSupplierDocument | null>(null);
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
  readonly save = output<BusinessPartnerPortalSupplierDocument>();
  readonly cancel = output<void>();
  readonly businessPartnerOptions = input<BusinessPartnerPortalBusinessPartner[]>([]);
  readonly legalEntityOptions = input<BusinessPartnerPortalLegalEntity[]>([]);
  readonly purchaseInvoiceHeaderOptions = input<BusinessPartnerPortalPurchaseInvoiceHeader[]>([]);

  protected readonly legalEntityItemToString = itemLabelOf(this.legalEntityOptions);

  // form
  protected readonly model = linkedSignal<{
    id: string | null;
    tenantId: string | null;
    businessPartnerId: string | null;
    legalEntityId: string | null;
    receptionChannel: string | null;
    documentNumber: string;
    documentType: string | null;
    status: string | null;
    classification: string | null;
    file: string | null;
    fileHash: string;
    supplierInvoiceNumber: string;
    supplierInvoiceDate: string | null;
    supplierInvoiceAmount: number | null;
    currencyCode: string;
    externalDocumentId: string;
    externalCompanyCode: string;
    externalProcessingStatus: string;
    purchaseInvoiceHeaderId: string | null;
    ocrConfidenceScore: number | null;
    ocrData: string | null;
    sentForProcessingAt: string | null;
    processedAt: string | null;
    linkedAt: string | null;
    errorCode: string;
    errorMessage: string;
    retryCount: number | null;
    lastRetryAt: string | null;
    notes: string;
    supplierNotes: string;
    rejectionNotes: string;
    isArchived: boolean;
  }>(() => {
    const init = this.initial();
    return {
      id: init?.id ?? null,
      tenantId: init?.tenantId ?? null,
      businessPartnerId: init?.businessPartnerId ?? null,
      legalEntityId: init?.legalEntityId ?? null,
      receptionChannel: init?.receptionChannel ?? null,
      documentNumber: init?.documentNumber ?? '',
      documentType: init?.documentType ?? null,
      status: init?.status ?? null,
      classification: init?.classification ?? null,
      file: init?.file ?? null,
      fileHash: init?.fileHash ?? '',
      supplierInvoiceNumber: init?.supplierInvoiceNumber ?? '',
      supplierInvoiceDate: init?.supplierInvoiceDate ?? null,
      supplierInvoiceAmount: init?.supplierInvoiceAmount ?? null,
      currencyCode: init?.currencyCode ?? '',
      externalDocumentId: init?.externalDocumentId ?? '',
      externalCompanyCode: init?.externalCompanyCode ?? '',
      externalProcessingStatus: init?.externalProcessingStatus ?? '',
      purchaseInvoiceHeaderId: init?.purchaseInvoiceHeaderId ?? null,
      ocrConfidenceScore: init?.ocrConfidenceScore ?? null,
      ocrData: init?.ocrData ?? null,
      sentForProcessingAt: init?.sentForProcessingAt ?? null,
      processedAt: init?.processedAt ?? null,
      linkedAt: init?.linkedAt ?? null,
      errorCode: init?.errorCode ?? '',
      errorMessage: init?.errorMessage ?? '',
      retryCount: init?.retryCount ?? null,
      lastRetryAt: init?.lastRetryAt ?? null,
      notes: init?.notes ?? '',
      supplierNotes: init?.supplierNotes ?? '',
      rejectionNotes: init?.rejectionNotes ?? '',
      isArchived: init?.isArchived ?? false,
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
    required(path.receptionChannel);
    maxLength(path.documentNumber, 64);
    required(path.status);
    maxLength(path.fileHash, 64);
    maxLength(path.supplierInvoiceNumber, 64);
    minLength(path.currencyCode, 3);
    maxLength(path.currencyCode, 3);
    maxLength(path.externalDocumentId, 64);
    maxLength(path.externalCompanyCode, 16);
    maxLength(path.externalProcessingStatus, 64);
    maxLength(path.errorCode, 64);
    required(path.retryCount);
    disabled(path.file, { when: () => this.createOnlyEditTransport() });
  });

  submit(): void {
    submit(this.signalForm, async () => {
      const { file, ...createOnlyRest } = this.model();
      this.save.emit(
        ((this.transportMode() ?? this.mode()) === 'edit'
          ? createOnlyRest
          : this.model()) as unknown as BusinessPartnerPortalSupplierDocument,
      );
    });
  }
}
