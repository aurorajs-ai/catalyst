/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/supplier-document.aurora.yaml
 */
import { Component, input, linkedSignal, output } from '@angular/core';
import { form, FormField, maxLength, minLength, required, submit } from '@angular/forms/signals';
import {
  DatePicker,
  DateTimePicker,
  SearchSelect,
  ToOptionsPipe,
  ValidationMessagePipe,
} from '@aurora';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmLabelImports } from '@spartan-ng/helm/label';
import { HlmSelectImports } from '@spartan-ng/helm/select';
import { HlmSwitchImports } from '@spartan-ng/helm/switch';
import { HlmTextareaImports } from '@spartan-ng/helm/textarea';
import {
  type BusinessPartnerPortalBusinessPartner,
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
    HlmLabelImports,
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
          <label
            hlmLabel
            for="businessPartnerId"
          >
            {{ t('business-partner-portal.supplier-document.BusinessPartnerId') }}
            <span
              aria-hidden="true"
              class="text-muted-foreground/70 align-top text-xs"
            >
              *
            </span>
          </label>
          <au-search-select
            aria-required="true"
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

        <hlm-field class="col-span-12 md:col-span-6">
          <label
            hlmLabel
            for="documentNumber"
          >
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
          <label
            hlmLabel
            for="documentType"
          >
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
          <label
            hlmLabel
            for="status"
          >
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
              <hlm-select-item value="LINKED">
                {{ t('business-partner-portal.supplier-document.Status.LINKED') }}
              </hlm-select-item>
              <hlm-select-item value="ERROR">
                {{ t('business-partner-portal.supplier-document.Status.ERROR') }}
              </hlm-select-item>
              <hlm-select-item value="REJECTED">
                {{ t('business-partner-portal.supplier-document.Status.REJECTED') }}
              </hlm-select-item>
            </hlm-select-content>
          </hlm-select>
          @for (error of signalForm.status().errors(); track error.kind) {
            <hlm-field-error [validator]="error.kind">
              {{ error | validationMessage }}
            </hlm-field-error>
          }
        </hlm-field>

        <hlm-field class="col-span-12 md:col-span-6">
          <label
            hlmLabel
            for="fileHash"
          >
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
          <label
            hlmLabel
            for="supplierInvoiceNumber"
          >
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
          <label
            hlmLabel
            for="supplierInvoiceDate"
          >
            {{ t('business-partner-portal.supplier-document.SupplierInvoiceDate') }}
          </label>
          <au-date-picker
            [triggerLabel]="t('SelectDate')"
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
          <label
            hlmLabel
            for="supplierInvoiceAmount"
          >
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
          <label
            hlmLabel
            for="currencyCode"
          >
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
          <label
            hlmLabel
            for="externalDocumentId"
          >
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
          <label
            hlmLabel
            for="externalCompanyCode"
          >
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
          <label
            hlmLabel
            for="externalProcessingStatus"
          >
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
          <label
            hlmLabel
            for="purchaseInvoiceHeaderId"
          >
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
          <label
            hlmLabel
            for="ocrConfidenceScore"
          >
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
          <label
            hlmLabel
            for="sentForProcessingAt"
          >
            {{ t('business-partner-portal.supplier-document.SentForProcessingAt') }}
          </label>
          <au-datetime-picker
            [triggerLabel]="t('SelectDate')"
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
          <label
            hlmLabel
            for="processedAt"
          >
            {{ t('business-partner-portal.supplier-document.ProcessedAt') }}
          </label>
          <au-datetime-picker
            [triggerLabel]="t('SelectDate')"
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
          <label
            hlmLabel
            for="linkedAt"
          >
            {{ t('business-partner-portal.supplier-document.LinkedAt') }}
          </label>
          <au-datetime-picker
            [triggerLabel]="t('SelectDate')"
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
          <label
            hlmLabel
            for="errorCode"
          >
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
          <label
            hlmLabel
            for="errorMessage"
          >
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
          <label
            hlmLabel
            for="retryCount"
          >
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
          <label
            hlmLabel
            for="lastRetryAt"
          >
            {{ t('business-partner-portal.supplier-document.LastRetryAt') }}
          </label>
          <au-datetime-picker
            [triggerLabel]="t('SelectDate')"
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
          <label
            hlmLabel
            for="notes"
          >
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
          <label
            hlmLabel
            for="supplierNotes"
          >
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
          <label
            hlmLabel
            for="rejectionNotes"
          >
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
          <label
            class="flex items-center"
            hlmLabel
            for="isArchived"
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

  // outputs
  readonly save = output<BusinessPartnerPortalSupplierDocument>();
  readonly cancel = output<void>();
  readonly businessPartnerOptions = input<BusinessPartnerPortalBusinessPartner[]>([]);
  readonly purchaseInvoiceHeaderOptions = input<BusinessPartnerPortalPurchaseInvoiceHeader[]>([]);

  // form
  protected readonly model = linkedSignal<{
    id: string | null;
    tenantId: string | null;
    businessPartnerId: string | null;
    documentNumber: string;
    documentType: string | null;
    status: string | null;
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
      documentNumber: init?.documentNumber ?? '',
      documentType: init?.documentType ?? null,
      status: init?.status ?? null,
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

  readonly signalForm = form(this.model, (path) => {
    required(path.businessPartnerId);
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
  });

  submit(): void {
    submit(this.signalForm, async () => {
      this.save.emit(this.model() as unknown as BusinessPartnerPortalSupplierDocument);
    });
  }
}
