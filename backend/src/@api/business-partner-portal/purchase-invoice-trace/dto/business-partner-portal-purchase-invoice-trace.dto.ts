/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/purchase-invoice-trace.aurora.yaml
 */
import { BusinessPartnerPortalPurchaseInvoiceHeaderDto } from '@api/business-partner-portal/purchase-invoice-header/index.js';
import { BusinessPartnerPortalPurchaseInvoiceTraceEventTypeEnum } from '@api/graphql.js';
import { IamAccountDto } from '@api/iam/account/index.js';
import { WrapperType } from '@aurorajs.dev/core-back';
import { ApiProperty } from '@nestjs/swagger';

export class BusinessPartnerPortalPurchaseInvoiceTraceDto {
  @ApiProperty({
    type: String,
    description:
      'Unique identifier for the trace row. UUID v4 format, generated automatically on creation.',
  })
  id: string;

  @ApiProperty({
    type: Number,
    description:
      'Auto-incrementing numeric identifier. Used for efficient sorting and as the tie-breaker when two rows share an instant, which is the normal case for the actions of one rules-engine run. Unique across all trace records.',
  })
  rowId: number;

  @ApiProperty({
    type: String,
    description:
      'Foreign key linking to the invoice this event happened to. Required: every trace row belongs to one invoice. Used to read the whole trace of an invoice. Declared without a database constraint, like the other children of the invoice.',
    example: '37ced715-d197-5a83-b1f4-24c3f9e0964c',
  })
  purchaseInvoiceHeaderId: string;

  @ApiProperty({
    type: () => BusinessPartnerPortalPurchaseInvoiceHeaderDto,
    description: 'BusinessPartnerPortalPurchaseInvoiceHeader [input here api field description]',
  })
  purchaseInvoiceHeader?: WrapperType<BusinessPartnerPortalPurchaseInvoiceHeaderDto>;

  @ApiProperty({
    enum: BusinessPartnerPortalPurchaseInvoiceTraceEventTypeEnum,
    description:
      'Kind of event the row records, which fixes the shape of detail. RULE_ACTION: one action executed by the rules engine, written by the rules engine recorder, one row per action of every matched rule of one evaluation. EXTRACTION_HANDLER_ERROR: a listener of the purchase invoice extracted event failed, written by the extraction flow, which then moves the invoice to review. SUPPLIER_DATA_COPIED and LEGAL_ENTITY_DATA_COPIED: the supplier or legal entity master data was copied onto the invoice header when it was assigned, written by the identification step or by a manual assignment. SUPPLIER_TIN_MISMATCH: the supplier tax id read from the document differs from the tax id of the portal supplier assigned to the invoice. CUSTOMER_TIN_WITHOUT_LEGAL_ENTITY: the customer tax id read from the document matches no legal entity, or several. TAX_UNMATCHED: a tax row read from the document (of a position or of the tax breakdown) matches no entry of the tax catalog; the invoice goes to review unless the legal entity sends invoices with unmatched taxes. TAX_AMBIGUOUS: a tax row matches several catalog entries, so the invoice always goes to review. TAX_AMOUNT_MISMATCH: the tax amount of a row differs from base x percentage beyond the rounding tolerance of the legal entity. TOTAL_AMOUNT_MISMATCH: a document-level sum (lines against the subtotal, or subtotal plus tax amounts against the total) differs beyond the total tolerance of the legal entity. LINE_AMOUNTS_TAX_INCLUSIVE_CONVERTED: the supplier printed the line amounts with the tax included, so the extraction converted them to net amounts before storing them; written by the extraction in the transaction that creates the invoice, one row per converted invoice. TAX_RATE_DEDUCED: the OCR read the tax breakdown as a single row with only the tax amount, so the extraction deduced the percentage (tax amount / subtotal) because it matches exactly one tax of the purchase catalog, completed the breakdown row and, when the lines were tax inclusive, the taxes of the lines; written by the extraction in the transaction that creates the invoice, one row per invoice. PDF_FORWARD_FAILED: the original document could not be forwarded to the mailboxes of a FORWARD_PDF rule action, written by the forwarder after the evaluation committed, so the RULE_ACTION row of that action still says it succeeded. State changes are not traced here, the state machine history holds them. Further event types are added together with the code that writes them.',
  })
  eventType: BusinessPartnerPortalPurchaseInvoiceTraceEventTypeEnum;

  @ApiProperty({
    type: String,
    description:
      'Identifier of the iam account whose operation caused the event. NULL when the system acted (a job, the ingestion pipeline). Has a relationship to the iam account so the trace can show who acted, but deliberately NO foreign key (avoidConstraint), as in the state machine history: the trace must survive the deletion of an account, and the relationship then resolves to null. Only internal code writes it.',
    example: '2416bff4-0667-5c51-bfa8-728f9a07454f',
  })
  accountId?: string;

  @ApiProperty({
    type: () => IamAccountDto,
    description: 'IamAccount [input here api field description]',
  })
  account?: WrapperType<IamAccountDto>;

  @ApiProperty({
    type: Object,
    description:
      'Content of the event, whose shape depends on eventType. For RULE_ACTION it holds the rule (ruleId, ruleName, priority), the action (actionId, actionTypeCode, sort, parameters) and its result (status, output, error). For EXTRACTION_HANDLER_ERROR it holds the event name and the error (name, message). For SUPPLIER_DATA_COPIED and LEGAL_ENTITY_DATA_COPIED it holds the origin of the copy (IDENTIFICATION, MANUAL_ASSIGNMENT or RE_IDENTIFICATION), the id of the master (businessPartnerId or legalEntityId) and the written fields (fields: name, previous value, new value). For SUPPLIER_TIN_MISMATCH it holds readTin (the tax id read from the document) and supplierTin (the tax id of the assigned supplier, null when the master has none). For CUSTOMER_TIN_WITHOUT_LEGAL_ENTITY it holds readTin (the customer tax id read, null when none was read). For TAX_UNMATCHED, TAX_AMBIGUOUS and TAX_AMOUNT_MISMATCH it holds rowKind (POSITION_TAX or TAX_BREAKDOWN), rowId (id of the tax row) and percentage (as read); TAX_UNMATCHED adds sent (true when the legal entity sends invoices with unmatched taxes, so the invoice did not go to review for this row); TAX_AMBIGUOUS adds candidateCodes (codes of the catalog taxes that match); TAX_AMOUNT_MISMATCH adds base, expectedAmount, readAmount and tolerance. For TOTAL_AMOUNT_MISMATCH it holds check (LINES_VS_SUBTOTAL or TOTAL), expectedAmount, readAmount and tolerance. For LINE_AMOUNTS_TAX_INCLUSIVE_CONVERTED it holds subtotal and total (as read from the document), tolerance (the largest difference that counted as equal when the sum of the lines was compared with them) and lines (positionNumber, before: the amount as read, after: the stored net amount; both null for a line without amount). For TAX_RATE_DEDUCED it holds subtotal, taxAmount and total (as read from the document), tolerance (the largest difference that counted as equal when subtotal plus tax amount were compared with the total) and percentage (the deduced one). For PDF_FORWARD_FAILED it holds recipients (the mailboxes the forward was meant for) and cause (the message of the failure). For RULE_ACTION it is stored as a snapshot of what the rules engine reported, so the trace stays readable after the rule or the action is edited or deleted.',
  })
  detail: any;

  @ApiProperty({
    type: String,
    description:
      'Instant of the event. Automatically set when the row is written, in the same transaction as the operation that caused it. This is the moment shown in the invoice trace.',
  })
  createdAt?: string;

  @ApiProperty({
    type: String,
    description:
      'Timestamp of the last update. The trace is append-only, so it always equals createdAt. Kept for schema consistency.',
  })
  updatedAt?: string;

  @ApiProperty({
    type: String,
    description:
      'Legacy soft delete timestamp kept for schema consistency. Trace rows are never deleted and no code reads or writes this column.',
  })
  deletedAt?: string;
}
