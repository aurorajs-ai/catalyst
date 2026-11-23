/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/purchase-invoice-header.module.yaml
 */
import { BusinessPartnerPortalUpdateSupplierDocumentByIdDto } from '@api/business-partner-portal/supplier-document/index.js';
import { WrapperType } from '@aurorajs.dev/core-back';
import { ApiProperty } from '@nestjs/swagger';
import { BusinessPartnerPortalPurchaseInvoiceHeaderCustomFieldValueInputDto } from './business-partner-portal-purchase-invoice-header-custom-field-value.dto.js';

export class BusinessPartnerPortalUpdatePurchaseInvoiceHeaderByIdDto {
  @ApiProperty({
    type: String,
    description:
      'Unique identifier for the purchase invoice. UUID v4 format, generated automatically on creation. Used as primary key for referencing this invoice across the system and in related modules (invoice lines, payments, accounting entries, expense tracking).',
  })
  id: string;

  @ApiProperty({
    type: String,
    description:
      "Invoice number provided by the supplier/vendor on their invoice document. Used for cross-referencing with supplier records, payment verification, and dispute resolution. NULL indicates supplier number not yet recorded. Should match exactly what appears on the supplier's invoice. Important for reconciliation and communication with suppliers. Indexed for fast lookup when referencing supplier documents.",
  })
  supplierInvoiceNumber?: string;

  @ApiProperty({
    type: String,
    description:
      'Number of the original invoice that this document rectifies, exactly as printed on the credit note (abono). Only meaningful when the document is a credit note; NULL otherwise. Free text with NO relationship to another portal invoice, because the original invoice may never have passed through the portal. Never required by the schema: a client that wants it mandatory on credit notes declares it with a rules-engine rule. It is the value for the reference invoice of the credit note in an ERP submission.',
  })
  originalSupplierInvoiceNumber?: string;

  @ApiProperty({
    type: String,
    description:
      "Acknowledgement identifier that SAP returns when the portal sends this invoice through the BTP API (PRD F12). It identifies the invoice in SAP and is used for cross-reference queries and audit trails. Distinct from supplierInvoiceNumber, which is the supplier's own reference. NULL until the invoice has been sent to SAP. Indexed for efficient lookup.",
  })
  externalId?: string;

  @ApiProperty({
    type: String,
    description:
      "Foreign key linking to the business partner (supplier/vendor) who issued this invoice. NULL while the supplier is not resolved yet: the extraction reads only the supplier name and tax id as printed (supplierLegalName, supplierTin), and the identification step resolves the supplier by that tax id afterwards (or by the receiving channel when the invoice came through the portal) and copies the master's fiscal data onto the header. Used to retrieve supplier information, apply supplier-specific terms, and track supplier payment history. Links to the business-partner module. Partner type should typically be SUPPLIER or VENDOR.",
    example: 'ec449203-946d-5608-bf28-eced300c3942',
  })
  businessPartnerId?: string;

  @ApiProperty({
    type: String,
    description:
      'Foreign key to the legal entity (receiving company, "sociedad") the invoice is addressed to. NULL when the receiving company is not identified yet. It starts as the legal entity of the receiving channel; the identification step keeps it when the customer tax id read matches it, or replaces it with the unique legal entity whose tax id matches. The copy of its fiscal data lives in legalEntityLegalName and legalEntityTin, frozen when the legal entity is assigned; this field stays as the reference to the master record.',
    example: '30f3bfa2-08d5-5c1b-a4a3-bacace167bbb',
  })
  legalEntityId?: string;

  @ApiProperty({
    type: String,
    description:
      'Fiscal position applied to this invoice, from the fiscal bounded context. It decides the tax treatment of the invoice. Editable per invoice. When a supplier is assigned and the invoice has none, it takes the purchases fiscal position of the supplier master (when the master has one); a fiscal position already on the invoice is never replaced by the copy. NULL means no fiscal position has been chosen yet. Constraint avoided to prevent circular dependencies across bounded contexts.',
    example: '4c621470-d105-5248-9c38-634589aa4ef3',
  })
  fiscalPositionId?: string;

  @ApiProperty({
    type: String,
    description:
      "Legal name of the supplier. The extraction stores it as printed on the invoice; when a supplier is assigned (identification or manual assignment) it is overwritten with the master's legal name (the name of the supplier's tenant). Copy frozen at that moment, not synchronized with the supplier master afterwards. businessPartnerId stays as the reference to the master record. NULL when not captured.",
  })
  supplierLegalName?: string;

  @ApiProperty({
    type: String,
    description:
      "Tax identification number of the supplier. The extraction stores it as printed on the invoice; when a supplier is assigned it is overwritten with the master's tax id, unless the master has none (the printed value is then kept). Copy frozen at that moment, not synchronized with the supplier master afterwards. businessPartnerId stays as the reference to the master record. NULL when not captured.",
  })
  supplierTin?: string;

  @ApiProperty({
    type: String,
    description:
      'First address line of the supplier. The extraction stores it as printed on the invoice; when a supplier with an active BILLING address is assigned, the whole address is overwritten with that address of the master (the primary one if several, otherwise the first by creation order), so an empty master field empties this one. A supplier without an active BILLING address leaves the printed value as it is. Copy frozen at that moment, not synchronized with the supplier master afterwards. NULL when not captured.',
  })
  supplierAddressLine1?: string;

  @ApiProperty({
    type: String,
    description:
      'Second address line of the supplier. The extraction stores it as printed on the invoice; when a supplier with an active BILLING address is assigned, it is overwritten with the second line of that address of the master (NULL if the master has none), as part of the whole-address copy. A supplier without an active BILLING address leaves the printed value as it is. Copy frozen at that moment, not synchronized with the supplier master afterwards. NULL when not captured.',
  })
  supplierAddressLine2?: string;

  @ApiProperty({
    type: String,
    description:
      'City of the supplier. The extraction stores it as printed on the invoice; when a supplier with an active BILLING address is assigned, it is overwritten with the city of that address of the master (NULL if the master has none), as part of the whole-address copy. A supplier without an active BILLING address leaves the printed value as it is. Copy frozen at that moment, not synchronized with the supplier master afterwards. NULL when not captured.',
  })
  supplierCity?: string;

  @ApiProperty({
    type: String,
    description:
      'Postal code of the supplier. The extraction stores it as printed on the invoice; when a supplier with an active BILLING address is assigned, it is overwritten with the postal code of that address of the master (NULL if the master has none), as part of the whole-address copy. A supplier without an active BILLING address leaves the printed value as it is. Copy frozen at that moment, not synchronized with the supplier master afterwards. NULL when not captured.',
  })
  supplierPostalCode?: string;

  @ApiProperty({
    type: String,
    description:
      'Province, state or region of the supplier, as free text. The extraction stores it as printed on the invoice; when a supplier with an active BILLING address is assigned, it is overwritten with the name of the level 2 administrative area of that address of the master, or the name of its level 1 area when it has no level 2 (NULL if it has neither), as part of the whole-address copy. A supplier without an active BILLING address leaves the printed value as it is. Copy frozen at that moment, not synchronized with the supplier master afterwards. NULL when not captured.',
  })
  supplierProvince?: string;

  @ApiProperty({
    type: String,
    description:
      'ISO 3166-1 alpha-2 country code of the supplier (e.g., ES, DE, MX). The extraction stores it as printed on the invoice; when a supplier with an active BILLING address is assigned, it is overwritten with the alpha-2 code of the country of that address of the master (NULL if the address has no country), as part of the whole-address copy. A supplier without an active BILLING address leaves the printed value as it is. Copy frozen at that moment, not synchronized with the supplier master afterwards. NULL when not captured.',
  })
  supplierCountryCode?: string;

  @ApiProperty({
    type: String,
    description:
      "Legal name of the receiving company. The extraction stores it as printed on the invoice; when a legal entity is assigned it is overwritten with the master's legal name (or its name when it has no legal name). Copy frozen at that moment, not synchronized with the legal entity master afterwards. legalEntityId stays as the reference to the master record. NULL when not captured.",
  })
  legalEntityLegalName?: string;

  @ApiProperty({
    type: String,
    description:
      "Tax identification number of the receiving company. The extraction stores it as printed on the invoice; when a legal entity is assigned it is overwritten with the master's tax id, unless the master has none (the printed value is then kept). Copy frozen at that moment, not synchronized with the legal entity master afterwards. legalEntityId stays as the reference to the master record. NULL when not captured.",
  })
  legalEntityTin?: string;

  @ApiProperty({
    type: String,
    description:
      "Date when the supplier issued their invoice. Used for accounting period classification, aging reports, and legal compliance. Should match the date on the supplier's invoice document. NULL when the extraction could not read it: the invoice goes to review and the reviewer completes it. May differ from the date we received or recorded the invoice. Used as reference point for calculating due dates and payment terms.",
  })
  invoiceDate?: string;

  @ApiProperty({
    type: String,
    description:
      'Posting (registration) date of the invoice in the accounting records (PRD F10, "fecha de registro"). Distinct from invoiceDate, the date the supplier issued the invoice, and from receivedDate. NULL until the invoice is registered.',
  })
  registrationDate?: string;

  @ApiProperty({
    type: String,
    description:
      'Date when we received the invoice from the supplier. Used for tracking receipt delays, processing time, and workflow monitoring. NULL indicates date not recorded or invoice not yet physically received. May be later than invoiceDate. Important for internal process monitoring and identifying bottlenecks in accounts payable.',
  })
  receivedDate?: string;

  @ApiProperty({
    type: String,
    description:
      'Date when payment to the supplier is due. May be specified on supplier invoice or calculated from invoiceDate plus payment terms (paymentTermDays). Used for accounts payable scheduling, cash flow planning, and avoiding late payment penalties. NULL indicates no specific due date or special terms. Important for managing working capital and supplier relationships.',
  })
  dueDate?: string;

  @ApiProperty({
    type: Number,
    description:
      'Taxable base of the invoice, after any discount or commission: the sum of the net amount (positionTotal) of the lines that carry no pass-through tax. A global discount or commission is a line of its own with a negative amount, so it lowers this sum; the header has no discount field. Calculated by the server in the review (the client never sends it) and, on extraction, read from the document. Stored in the invoice currency. Required field, defaults to 0.00 for new invoices. Base for the tax calculations. Final invoice figure in cents, as the invoice prints it: read from the invoice or derived once from the lines and rounded; no line calculation starts from it.',
  })
  subtotal?: number;

  @ApiProperty({
    type: Number,
    description:
      'Total tax amount on the invoice (VAT, sales tax, etc.). Sum of all taxes from invoice lines. Stored in the invoice currency. Required field, defaults to 0.00. Used for tax recovery/deduction, accounting entries, and financial reporting. Tax treatment depends on applicable regulations and company tax status. Final invoice figure in cents, as the invoice prints it: read from the invoice or derived once from the lines and rounded; no line calculation starts from it.',
  })
  taxAmount?: number;

  @ApiProperty({
    type: Boolean,
    description:
      'True when the amounts of the tax breakdown rows are stored as entered (manual mode) instead of being derived from the taxable base and the percentage (automatic mode). The review screen switches it per invoice; the extraction pipeline sets it to true because the breakdown amounts it stores are the ones printed on the paper invoice. Defaults to false for any invoice created outside the extraction.',
  })
  hasManualTaxAmounts?: boolean;

  @ApiProperty({
    type: Number,
    description:
      'Total the invoice charges, which is the amount we must pay: subtotal + taxAmount, where taxAmount adds each tax breakdown row with its sign (a credit line contributes negatively and its withholding positively) and a pass-through row adds its base as is. A discount or commission is already a negative line inside subtotal and its tax, so nothing else is subtracted. Calculated by the server in the review; on extraction, read from the document. Stored in the invoice currency. Required field, defaults to 0.00. Used in accounts payable, payment processing, cash flow planning, and expense reporting. Indexed for filtering and sorting. Final invoice figure in cents, as the invoice prints it: read from the invoice or derived once from the lines and rounded; no line calculation starts from it.',
  })
  totalAmount?: number;

  @ApiProperty({
    type: Number,
    description:
      'Amount already paid to the supplier. Accumulated from payment transactions. Stored in the invoice currency. Required field, defaults to 0.00 for new invoices. Used to calculate outstanding balance (totalAmount - paidAmount). Important for cash flow tracking. Final invoice figure in cents, as the invoice prints it: read from the invoice or derived once from the lines and rounded; no line calculation starts from it.',
  })
  paidAmount?: number;

  @ApiProperty({
    type: String,
    description:
      'ISO 4217 code of the currency read from the invoice (e.g., USD, EUR, GBP, MXN). All monetary amounts of the invoice are stored in this currency; there is no currency conversion. NULL when the extraction could not read it: the invoice goes to review and the reviewer completes it. No default: it is always taken from the invoice. Must be a valid currency code.',
  })
  currencyCode?: string;

  @ApiProperty({
    type: String,
    description:
      'Payment method text as printed on the invoice (e.g., "Transferencia bancaria"), whether or not it matches an entry of the payment-method catalog. NULL when the invoice shows no payment method or the extraction does not detect it. paymentMethodId holds the catalog entry when the label matches one.',
  })
  paymentMethodLabel?: string;

  @ApiProperty({
    type: String,
    description:
      'Foreign key to the payment-method catalog entry matching paymentMethodLabel. Only OUTGOING methods (direction = OUTGOING, the ones used to pay suppliers) are valid; the backend rejects any other with a 400 and the form offers only OUTGOING methods. NULL when the label is NULL or does not match any catalog entry.',
    example: 'f1eb7239-ed91-5383-adee-8a79eb733527',
  })
  paymentMethodId?: string;

  @ApiProperty({
    type: Number,
    description:
      "Payment terms in days for this specific invoice. Typically matches supplier's standard terms but can vary per invoice. Used to calculate dueDate (invoiceDate + paymentTermDays). NULL indicates special terms or terms specified directly in dueDate. Common values: 0 (immediate), 15 (net 15), 30 (net 30), 45 (net 45), 60 (net 60), 90 (net 90). Important for cash flow planning and supplier relationship management.",
  })
  paymentTermDays?: number;

  @ApiProperty({
    type: String,
    description:
      'Internal notes or comments about this purchase invoice. Can include approval notes, reconciliation details, payment instructions, or context about the purchase. NULL indicates no notes. Not shared with supplier. Used by accounts payable staff for coordination, issue tracking, and documentation. May include references to purchase orders, delivery notes, or contracts.',
  })
  notes?: string;

  @ApiProperty({
    type: String,
    description:
      'Notes from the approval process. Can include approver comments, conditions, or reasons for approval/rejection. NULL indicates no approval notes or invoice not yet reviewed. Used for audit trail, workflow transparency, and communicating approval decisions. Important for internal controls and compliance.',
  })
  approvalNotes?: string;

  @ApiProperty({
    type: () => BusinessPartnerPortalUpdateSupplierDocumentByIdDto,
    description:
      'Inverse 1:1 navigation to the supplier-document that originated this purchase invoice. The foreign key lives on the supplier-document side (purchaseInvoiceHeaderId); this side only declares read navigation, no FK column. NULL when no supplier document is linked to this invoice (e.g., invoices entered manually, not sourced from an uploaded document). Enforced 1:1 by a unique index on supplier-document.purchaseInvoiceHeaderId. Used in the invoice detail to view and open the original document (number, status, and its uploaded file).',
  })
  supplierDocument?: WrapperType<BusinessPartnerPortalUpdateSupplierDocumentByIdDto>;

  @ApiProperty({
    type: Object,
    description:
      'Fallback plan for non-standard invoice fields that have no dedicated column. No code reads or writes it while custom fields are the active path (see T-165 and T-166). NULL by default.',
  })
  meta?: any;

  @ApiProperty({
    type: [BusinessPartnerPortalPurchaseInvoiceHeaderCustomFieldValueInputDto],
    description:
      'Custom field values to upsert by definitionId — a null value deletes the persisted row, an omitted definition is left untouched',
    required: false,
  })
  customFieldValues?: BusinessPartnerPortalPurchaseInvoiceHeaderCustomFieldValueInputDto[];
}
