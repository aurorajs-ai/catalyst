/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/supplier-document.aurora.yaml
 */
import { BusinessPartnerPortalBusinessPartnerDto } from '@api/business-partner-portal/business-partner/index.js';
import { BusinessPartnerPortalLegalEntityDto } from '@api/business-partner-portal/legal-entity/index.js';
import { BusinessPartnerPortalPurchaseInvoiceHeaderDto } from '@api/business-partner-portal/purchase-invoice-header/index.js';
import {
  BusinessPartnerPortalSupplierDocumentClassificationEnum,
  BusinessPartnerPortalSupplierDocumentDocumentTypeEnum,
  BusinessPartnerPortalSupplierDocumentReceptionChannelEnum,
  BusinessPartnerPortalSupplierDocumentStatusEnum,
} from '@api/graphql.js';
import { IamTenantDto } from '@api/iam/tenant/index.js';
import { WrapperType } from '@aurorajs.dev/core-back';
import { ApiProperty } from '@nestjs/swagger';

export class BusinessPartnerPortalSupplierDocumentDto {
  @ApiProperty({
    type: String,
    description:
      'Unique identifier for the supplier document upload. UUID v4 format, generated automatically on creation. Used as primary key for tracking document lifecycle and referencing in external system integration callbacks.',
  })
  id: string;

  @ApiProperty({
    type: Number,
    description:
      'Auto-incrementing sequential identifier for the supplier document. Used for internal ordering, human-readable reference (e.g., "DOC-00001234"), and optimized queries. Not exposed in external APIs. Provides stable identifier for database operations.',
  })
  rowId: number;

  @ApiProperty({
    type: String,
    description:
      'Foreign key reference to the tenant this document belongs to. NULL until the document is identified: a mailbox or manual reception arrives with no known tenant, and this field is filled in later by the identification flow. A portal upload always supplies it at creation. Indexed for efficient queries when loading all documents for a specific tenant. Constraint avoided to keep the FK a soft reference, consistent with its nullable, post-hoc nature.',
    example: 'b90b3391-780a-5e2b-b36b-d08548e79a7a',
  })
  tenantId?: string;

  @ApiProperty({
    type: () => IamTenantDto,
    description: 'IamTenant [input here api field description]',
  })
  tenant?: WrapperType<IamTenantDto>;

  @ApiProperty({
    type: String,
    description:
      'Foreign key to the business partner (supplier) who owns this document. NULL until the document is identified: a mailbox or manual reception arrives with no known supplier, and this field is filled in later by the identification flow. A portal upload always supplies it at creation, since the supplier is the authenticated uploader. Used to filter documents by supplier in the portal view once identified. Partner type should be SUPPLIER or VENDOR.',
    example: 'ec449203-946d-5608-bf28-eced300c3942',
  })
  businessPartnerId?: string;

  @ApiProperty({
    type: () => BusinessPartnerPortalBusinessPartnerDto,
    description: 'BusinessPartnerPortalBusinessPartner [input here api field description]',
  })
  businessPartner?: WrapperType<BusinessPartnerPortalBusinessPartnerDto>;

  @ApiProperty({
    type: String,
    description:
      'Foreign key to the legal entity (receiving company/"sociedad") this document was received by, for the EMAIL and MANUAL channels. NULL for a PORTAL upload until the receiving company is identified from the invoice\'s customer tax id — the portal supplier has no notion of which of the organization\'s legal entities they are invoicing at upload time.',
    example: '30f3bfa2-08d5-5c1b-a4a3-bacace167bbb',
  })
  legalEntityId?: string;

  @ApiProperty({
    type: () => BusinessPartnerPortalLegalEntityDto,
    description: 'BusinessPartnerPortalLegalEntity [input here api field description]',
  })
  legalEntity?: WrapperType<BusinessPartnerPortalLegalEntityDto>;

  @ApiProperty({
    enum: BusinessPartnerPortalSupplierDocumentReceptionChannelEnum,
    description:
      "How this document reached the system. Every writer states its channel explicitly (no default). EMAIL: extracted from a legal entity's company mailbox by the ingestion job, with no supplier/tenant known yet. MANUAL: uploaded by back-office staff in the admin panel, also without a known supplier/tenant. PORTAL: uploaded by an authenticated supplier in the portal, which supplies both businessPartnerId and tenantId at creation. Indexed to filter the intake queue by channel.",
  })
  receptionChannel: BusinessPartnerPortalSupplierDocumentReceptionChannelEnum;

  @ApiProperty({
    type: String,
    description:
      'Unique internal document number assigned on upload. Follows sequential format (e.g., "SDOC-2024-000001"). Used as primary reference in communications with supplier and integration logs. Cannot be changed after creation. Generated automatically by the system.',
  })
  documentNumber?: string;

  @ApiProperty({
    enum: BusinessPartnerPortalSupplierDocumentDocumentTypeEnum,
    description:
      'Classification of the uploaded document. INVOICE: Standard supplier invoice for goods/services. CREDIT_NOTE: Adjustment reducing amount owed. DEBIT_NOTE: Adjustment increasing amount owed. PROFORMA: Preliminary invoice for review. OTHER: Miscellaneous supporting documents. Used by the processing system to apply appropriate processing rules.',
  })
  documentType?: BusinessPartnerPortalSupplierDocumentDocumentTypeEnum;

  @ApiProperty({
    enum: BusinessPartnerPortalSupplierDocumentStatusEnum,
    description:
      "Current processing status of the document. PENDING_UPLOAD: Upload initiated but file not yet received. UPLOADED: File received and stored successfully. VALIDATED: Document manually validated by operator, ready to be sent for processing. SENT_FOR_PROCESSING: Document transmitted to external system for OCR processing. PROCESSING: External system actively processing (OCR, data extraction). PROCESSED: Processing completed, data available. LINKED: Purchase invoice created and linked to this document. ERROR: Processing failed (see errorCode/errorMessage). REJECTED: Document rejected by external system or manually. DISCARDED: The extraction job decided the document is not an invoice (or the classifier's confidence is below the discard threshold); the pipeline stops there and no purchase invoice is created.",
  })
  status: BusinessPartnerPortalSupplierDocumentStatusEnum;

  @ApiProperty({
    enum: BusinessPartnerPortalSupplierDocumentClassificationEnum,
    description:
      'Verdict of the extraction job about whether the document is an invoice. INVOICE: classified as an invoice with enough confidence for the invoice creation flow to proceed. DOUBTFUL: classified as an invoice but with confidence below the doubt threshold, so the invoice created from it needs human review. NOT_INVOICE: not an invoice, or confidence below the discard threshold; the document ends in status DISCARDED. Both thresholds are runtime configuration (key-value), not constants. NULL until the extraction job has classified the document. Set by the extraction job together with ocrData; read by the invoice creation step.',
  })
  classification?: BusinessPartnerPortalSupplierDocumentClassificationEnum;

  @ApiProperty({
    type: Object,
    description:
      'Descriptor of the stored file, exactly as returned by the storage-account file-manager port (StorageAccountFileManagerFile). Supplier-document files are always stored private. Structure: {id: string, originFilename: string, filename: string, mimetype: string, extension: string, relativePathSegments: string[], containerName?: string, width?: number, height?: number, size?: number, url?: string, isUploaded: boolean, visibility?: public | private, meta?: object}. url is persisted UNSIGNED: every read signs it into a short-lived URL through the storage-account signed-url port, and a signed URL is never stored because it expires. NULL if upload not completed.',
  })
  file?: any;

  @ApiProperty({
    type: String,
    description:
      'SHA-256 hash of the uploaded file content. Used for duplicate detection (prevent same invoice uploaded twice), integrity verification, and audit trail. Calculated server-side after upload completes. NULL during upload or if calculation fails. Indexed for fast duplicate lookups. 64 chars for hex-encoded SHA-256.',
  })
  fileHash?: string;

  @ApiProperty({
    type: String,
    description:
      'Invoice number as provided by the supplier on upload or extracted from document by OCR. Used for reference before processing completes. May differ from OCR-extracted value (see ocrInvoiceNumber). NULL if not provided by supplier. Indexed for supplier lookups when checking upload status.',
  })
  supplierInvoiceNumber?: string;

  @ApiProperty({
    type: String,
    description:
      'Invoice date as provided by the supplier on upload. Used for reference and initial validation before processing. May be corrected by OCR results. NULL if not provided by supplier. Helps prioritize processing by invoice age.',
  })
  supplierInvoiceDate?: string;

  @ApiProperty({
    type: Number,
    description:
      "Total invoice amount as declared by supplier on upload. Used for initial validation and matching against OCR results. NULL if not provided. Discrepancies between declared and OCR-extracted amounts may trigger review workflow. Stored in supplier's declared currency.",
  })
  supplierInvoiceAmount?: number;

  @ApiProperty({
    type: String,
    description:
      'ISO 4217 currency code for the invoice amount (e.g., "USD", "EUR", "MXN"). As declared by supplier or extracted by OCR. NULL if not specified. Used for amount validation and purchase invoice creation.',
  })
  currencyCode?: string;

  @ApiProperty({
    type: String,
    description:
      'Document ID assigned by the external processing system after successful processing. Format depends on external system configuration. NULL until processing completes. Used to query external system for processing results and link back. Primary reference for external integration. Indexed for fast lookups on webhook callbacks.',
  })
  externalDocumentId?: string;

  @ApiProperty({
    type: String,
    description:
      'Company code in the external system where the invoice will be posted. Determined by business rules based on supplier and document type. NULL until external system assignment. Used for routing to correct instance in multi-company environments.',
  })
  externalCompanyCode?: string;

  @ApiProperty({
    type: String,
    description:
      'Detailed processing status from the external system. Provides granular status beyond our simplified enum (e.g., "OCR_COMPLETE", "VALIDATION_PENDING", "POSTED", "PARKED"). NULL until external system begins processing. Updated via webhook or polling. Used for detailed status display and troubleshooting.',
  })
  externalProcessingStatus?: string;

  @ApiProperty({
    type: String,
    description:
      'Foreign key to the purchase invoice header created from this document after processing. NULL until processing completes and invoice is created in our system. Establishes the link between uploaded document and registered invoice. Allows supplier to navigate from their upload to the resulting invoice record. Set when status transitions to LINKED.',
    example: '37ced715-d197-5a83-b1f4-24c3f9e0964c',
  })
  purchaseInvoiceHeaderId?: string;

  @ApiProperty({
    type: () => BusinessPartnerPortalPurchaseInvoiceHeaderDto,
    description:
      'Foreign key to the purchase invoice header created from this document after processing. NULL until processing completes and invoice is created in our system. Establishes the link between uploaded document and registered invoice. Allows supplier to navigate from their upload to the resulting invoice record. Set when status transitions to LINKED.',
  })
  purchaseInvoiceHeader?: WrapperType<BusinessPartnerPortalPurchaseInvoiceHeaderDto>;

  @ApiProperty({
    type: Number,
    description:
      'Overall OCR confidence score from the processing system (0.00 to 100.00). Indicates reliability of extracted data. NULL until OCR completes. Low scores may trigger manual review. Used for quality metrics and processing decisions. Display as percentage in UI. Scores below threshold (e.g., 80%) may require manual verification.',
  })
  ocrConfidenceScore?: number;

  @ApiProperty({
    type: Object,
    description:
      'The ORIGINAL OCR extraction results from the processing system, in JSON format. Contains structured data extracted from the document: invoice number, date, line items, amounts, vendor info, tax details, etc. NULL until OCR completes. Write-once: once a value is persisted here, it is never modified afterward — the update-by-id handler rejects a second write that differs from the stored value (an identical echo is accepted). Used to create the purchase invoice and for displaying the extracted data to the supplier for verification. Schema depends on processing system configuration.',
  })
  ocrData?: any;

  @ApiProperty({
    type: String,
    description:
      'Timestamp when document was transmitted to the external processing system. NULL until transmission occurs. Used for SLA tracking, processing time metrics, and troubleshooting delays. Set when status transitions to SENT_FOR_PROCESSING.',
  })
  sentForProcessingAt?: string;

  @ApiProperty({
    type: String,
    description:
      'Timestamp when the external system completed processing (success or failure). NULL until processing completes. Used for SLA tracking, processing time metrics, and audit trail. Set when status transitions to PROCESSED, DISCARDED, ERROR, or REJECTED. Processing time = processedAt - sentForProcessingAt.',
  })
  processedAt?: string;

  @ApiProperty({
    type: String,
    description:
      "Timestamp when purchase invoice was created and linked to this document. NULL until linking occurs. Set when status transitions to LINKED. Represents the moment the supplier's invoice becomes a registered purchase invoice in the system.",
  })
  linkedAt?: string;

  @ApiProperty({
    type: String,
    description:
      'Error code from the external processing system or internal validation when processing fails. NULL if no error. Standardized codes for programmatic handling (e.g., "OCR_FAILED", "INVALID_FORMAT", "DUPLICATE_INVOICE", "VENDOR_MISMATCH", "PROCESSING_TIMEOUT"). Indexed for error analysis and reporting. Used with errorMessage for full context.',
  })
  errorCode?: string;

  @ApiProperty({
    type: String,
    description:
      'Human-readable error message when processing fails. NULL if no error. Provides detailed explanation for supplier and support staff. May contain technical details from external system or validation rules. Displayed in portal when status is ERROR or REJECTED. Not used for programmatic decisions (use errorCode instead).',
  })
  errorMessage?: string;

  @ApiProperty({
    type: Number,
    description:
      'Number of times processing has been retried after failure. Starts at 0. Incremented on each retry attempt. Used to limit automatic retries (e.g., max 3) and track problematic documents. High retry count indicates persistent issues requiring manual intervention.',
  })
  retryCount: number;

  @ApiProperty({
    type: String,
    description:
      'Timestamp of the last retry attempt. NULL if never retried. Used for retry scheduling (exponential backoff), preventing too-frequent retries, and audit trail. Updated each time a retry is initiated.',
  })
  lastRetryAt?: string;

  @ApiProperty({
    type: String,
    description:
      'Internal notes about the document processing. Can include manual review comments, special handling instructions, or resolution notes for errors. NULL indicates no notes. Not visible to supplier unless explicitly shared. Used by accounts payable staff for coordination and documentation.',
  })
  notes?: string;

  @ApiProperty({
    type: String,
    description:
      'Notes provided by the supplier during upload. Can include context about the invoice, special instructions, or references to related documents/POs. NULL if no notes provided. Visible to both supplier and internal staff. May be passed to the processing system as additional context.',
  })
  supplierNotes?: string;

  @ApiProperty({
    type: String,
    description:
      'Notes explaining why the document was rejected. NULL if not rejected. Provides context for suppliers and internal staff. Used for tracking and resolving issues.',
  })
  rejectionNotes?: string;

  @ApiProperty({
    type: Boolean,
    description:
      'Indicates if the document has been archived after successful processing. Archived documents may be moved to cold storage and excluded from active listings. Set to true after document is linked and retention period passes. Used for storage optimization and list filtering. Defaults to false.',
  })
  isArchived: boolean;

  @ApiProperty({
    type: String,
    description:
      'Timestamp when the document record was created (upload initiated). Automatically set on record creation. Part of audit trail for tracking document lifecycle. Used for reporting on upload patterns and SLA calculations.',
  })
  createdAt?: string;

  @ApiProperty({
    type: String,
    description:
      'Timestamp of the last modification to this document record. Automatically updated on any field change. Used for tracking document state changes, cache invalidation, and audit compliance. Important for monitoring processing progress.',
  })
  updatedAt?: string;

  @ApiProperty({
    type: String,
    description:
      'Soft delete timestamp. NULL indicates active document. When set, document is hidden from normal queries but preserved for audit purposes. Deleted documents remain accessible for compliance and historical queries. Physical file may be retained per retention policy even when record is soft-deleted.',
  })
  deletedAt?: string;
}
