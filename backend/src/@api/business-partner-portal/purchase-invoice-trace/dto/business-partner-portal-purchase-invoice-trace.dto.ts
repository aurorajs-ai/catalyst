/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/purchase-invoice-trace.module.yaml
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
      'Kind of event the row records, which fixes the shape of detail. RULE_ACTION: one action executed by the rules engine, written by the rules engine recorder, one row per action of every matched rule of one evaluation. EXTRACTION_HANDLER_ERROR: a listener of the purchase invoice extracted event failed, or the second extraction step (step 2) could not run or finish, written by the extraction flow or by the step 2 job, which then leaves the invoice in review (IN_REVIEW) holding the EXTENDING_FAILED issue when step 2 failed, including when the custom-field value store rejects what step 2 wrote, or the EXTRACTION_FAILED issue when a listener failed. SUPPLIER_DATA_COPIED and LEGAL_ENTITY_DATA_COPIED: the supplier or legal entity master data was copied onto the invoice header when it was assigned, written by the identification step or by a manual assignment. SUPPLIER_TIN_MISMATCH: the supplier tax id read from the document differs from the tax id of the portal supplier assigned to the invoice. CUSTOMER_TIN_WITHOUT_LEGAL_ENTITY: the customer tax id read from the document matches no legal entity, or several. SUPPLIER_NAME_TIEBREAK: the supplier tax id read from the document matched two or more suppliers, so the identification compared the supplier name read with their names; written by the identification step in the transaction of its other writes, with or without a winner, and informational only: it never drives the flow. TAX_UNMATCHED: a tax row read from the document (of a position or of the tax breakdown) matches no entry of the tax catalog; the invoice goes to review unless the legal entity sends invoices with unmatched taxes. TAX_AMBIGUOUS: a tax row matches several catalog entries, so the invoice always goes to review. TAX_AMOUNT_MISMATCH: the tax amount of a row differs from base x percentage beyond the rounding tolerance of the legal entity. TOTAL_AMOUNT_MISMATCH: a document-level sum (lines against the subtotal, or subtotal plus tax amounts against the total) differs beyond the total tolerance of the legal entity. LINE_AMOUNTS_TAX_INCLUSIVE_CONVERTED: the supplier printed the line amounts with the tax included, so the extraction converted them to net amounts before storing them; written by the extraction in the transaction that creates the invoice, one row per converted invoice. TAX_RATE_DEDUCED: the OCR read the tax breakdown as a single row with only the tax amount, so the extraction deduced the percentage (tax amount / subtotal) because it matches exactly one tax of the purchase catalog, completed the breakdown row and, when the lines were tax inclusive, the taxes of the lines; written by the extraction in the transaction that creates the invoice, one row per invoice. PDF_FORWARD_FAILED: the original document could not be forwarded to the mailboxes of a FORWARD_PDF rule action, written by the forwarder after the evaluation committed, so the RULE_ACTION row of that action still says it succeeded. EXTRACTION_STEP_TWO_REQUESTED: the first identification pass decided that step 2 is needed and moved the invoice to the EXTENDING state; written by the identification pipeline in the transaction of that move, it records the data that led to the decision for the audit. The trace is read-only and never drives the flow. EXTRACTION_STEP_TWO_FIELDS_READ: one step 2 run finished and reconciled its answer with step 1, written by the step 2 job in the transaction that writes the new values, one row per run. EXTRACTION_STEP_TWO_RECONCILED: one step 2 run made the reconciliation of a doubtful invoice, written by the step 2 job in the transaction of its move, one row per run that reconciled; the trace is a record for the reviewer and for measuring a new prompt, and no step reads it to decide the flow. REQUIRED_EXTRACTION_FIELDS_MISSING: a field the effective extraction profile declares required has no value on the invoice, so the processing step sets the REQUIRED_FIELDS_MISSING issue while the invoice is in PROCESSING; written on every pass that finds one. SENT_TO_ERP: the send job got the acknowledgement of the ERP adapter, written by the send worker in the transaction that moves the invoice to the SENT state. SEND_FAILED: the send could not be completed, written by the send worker when a rejection or the last failed attempt moves the invoice to ERROR with the SEND_ERP_ERROR issue, or by the send producer when the job could not be enqueued. ARCHIVED: the archive port stored the invoice file in the archive of its legal entity, written by the archive worker in the transaction that moves the invoice to the ARCHIVED state. ARCHIVE_FAILED: the archive could not be completed, written by the archive worker when a configuration failure or the last failed attempt ends the job, or by the archive producer when the job could not be enqueued; the invoice stays in SENT, holding the ARCHIVE_FAILED issue, and nothing is deleted. State changes are not traced here, the state machine history holds them. Further event types are added together with the code that writes them.',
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
      'Content of the event, whose shape depends on eventType. For RULE_ACTION it holds the rule (ruleId, ruleName, priority), the action (actionId, actionTypeCode, sort, parameters) and its result (status, output, error). For EXTRACTION_HANDLER_ERROR it holds the event name and the error (name, message). For SUPPLIER_DATA_COPIED and LEGAL_ENTITY_DATA_COPIED it holds the origin of the copy (IDENTIFICATION, MANUAL_ASSIGNMENT or RE_IDENTIFICATION), the id of the master (businessPartnerId or legalEntityId) and the written fields (fields: name, previous value, new value). For SUPPLIER_TIN_MISMATCH it holds readTin (the tax id read from the document) and supplierTin (the tax id of the assigned supplier, null when the master has none). For CUSTOMER_TIN_WITHOUT_LEGAL_ENTITY it holds readTin (the customer tax id read, null when none was read). For SUPPLIER_NAME_TIEBREAK it holds readName (the supplier name read, null when none was read), candidates (one entry per supplier that shares the tax id: id, name and score, the share of the words of the shorter name found in the other one, from 0 to 1) and winnerId (the supplier assigned, null when no candidate won clearly and the invoice stays with several suppliers). For TAX_UNMATCHED, TAX_AMBIGUOUS and TAX_AMOUNT_MISMATCH it holds rowKind (POSITION_TAX or TAX_BREAKDOWN), rowId (id of the tax row) and percentage (as read); TAX_UNMATCHED adds sent (true when the legal entity sends invoices with unmatched taxes, so the invoice did not go to review for this row); TAX_AMBIGUOUS adds candidateCodes (codes of the catalog taxes that match); TAX_AMOUNT_MISMATCH adds base, expectedAmount, readAmount and tolerance. For TOTAL_AMOUNT_MISMATCH it holds check (LINES_VS_SUBTOTAL or TOTAL), expectedAmount, readAmount and tolerance. For LINE_AMOUNTS_TAX_INCLUSIVE_CONVERTED it holds subtotal and total (as read from the document), tolerance (the largest difference that counted as equal when the sum of the lines was compared with them) and lines (positionNumber, before: the amount as read, after: the stored net amount; both null for a line without amount). For TAX_RATE_DEDUCED it holds subtotal, taxAmount and total (as read from the document), tolerance (the largest difference that counted as equal when subtotal plus tax amount were compared with the total) and percentage (the deduced one). For PDF_FORWARD_FAILED it holds recipients (the mailboxes the forward was meant for) and cause (the message of the failure). For EXTRACTION_HANDLER_ERROR it also holds step when the failing part is not a listener of the extracted event: EXTRACTION_STEP_TWO (the step 2 job failed for good, with its attempts exhausted or an unrecoverable answer), EXTRACTION_STEP_TWO_ENQUEUE (the step 2 job could not be enqueued) or EXTRACTION_STEP_TWO_CUSTOM_FIELD_VALUES (the value store rejected the custom values step 2 wrote); the step 2 steps carry no event name and hold step and error. For EXTRACTION_STEP_TWO_REQUESTED it holds outcome (the resolve result of the pass: invoiceId, legalEntityId, the supplier status and tin mismatch, the legal entity status and the customer tax id read), isSupplierAssociated (true when an identification rule assigned the supplier) and reasons (one entry per field step 2 reads: kind PROFILE_FIELD when the effective profile declares the field, LOW_CONFIDENCE when a dictionary field holding a value has a step 1 confidence under the threshold, plus scope, origin FIXED or CUSTOM and code and, for LOW_CONFIDENCE, confidence: the lowest step 1 confidence of the field; a field can have both). For EXTRACTION_STEP_TWO_FIELDS_READ it holds model and promptVersion (of the call), fields (one entry per requested header field and per requested line field and stored position: scope HEADER or LINE, origin FIXED or CUSTOM, code, positionId and positionNumber (both null for a header field), stepOneValue as stored by step 1, stepTwoValue as the model answered it, typed (the option codes for a choice field), or the raw answer when it could not be read as the field type, discardedValues (the codes of a multiple-choice answer that matched no active option), outcome REPLACED, KEPT_HUMAN_CORRECTION, NOT_FOUND or EQUAL, and isDiscrepant, true only when both values exist and differ) and droppedLines (the answers for a positionNumber the invoice does not have: positionNumber, code and value as answered). For EXTRACTION_STEP_TWO_RECONCILED it holds model, promptVersion, reconciled (boolean), humanReviewReason (text or null), values (the reconciled values as the model answered them) and actions (every action as answered: field, kind, from, to, operation, evidence, explanation, plus the outcome CONFIRMED, APPLIED, INVALID_ARITHMETIC, KEPT_HUMAN_CORRECTION, SUPERSEDED, NOT_APPLICABLE or UNREADABLE that the code decided). For REQUIRED_EXTRACTION_FIELDS_MISSING it holds missing (one entry per required field without value: scope HEADER or LINE, origin FIXED or CUSTOM, code and positionNumbers, the ascending positions that lack the value for a LINE field and null for a header field). For SENT_TO_ERP it holds externalId (the acknowledgement id the adapter returned, stored in the invoice externalId too) and messages (the non-error messages the ERP answered, when there are any). For SEND_FAILED it holds kind (TRANSPORT when a retry could help, REJECTED when the ERP refused the invoice or it cannot be sent, ENQUEUE when the send job could not be enqueued), httpStatus (when the failure has one), messages (the messages the ERP answered, each with messageType and message, when there are any) and error (name and message of the failure, never headers or credentials). For ARCHIVED it holds remotePath (where the archive stored the file). For ARCHIVE_FAILED it holds kind (CONFIGURATION when the legal entity archive configuration is incomplete or its credentials are rejected, TRANSPORT when a retry could help and the attempts ran out, DATA when the invoice lacks what its archive path needs (invoice date, supplier or legal entity external id) or its stored document file, ENQUEUE when the archive job could not be enqueued), code (the archive port error code, when the failure has one) and error (name and message of the failure, never credentials). For RULE_ACTION it is stored as a snapshot of what the rules engine reported, so the trace stays readable after the rule or the action is edited or deleted.',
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
