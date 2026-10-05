/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/purchase-invoice-header.aurora.yaml
 */
import { AutomationStateMachineHistoryDto } from '@api/automation/state-machine-history/index.js';
import { AutomationStateMachineStateDto } from '@api/automation/state-machine-state/index.js';
import { BusinessPartnerPortalBusinessPartnerDto } from '@api/business-partner-portal/business-partner/index.js';
import { BusinessPartnerPortalLegalEntityDto } from '@api/business-partner-portal/legal-entity/index.js';
import { BusinessPartnerPortalPaymentMethodDto } from '@api/business-partner-portal/payment-method/index.js';
import { BusinessPartnerPortalPurchaseInvoicePositionDto } from '@api/business-partner-portal/purchase-invoice-position/index.js';
import { BusinessPartnerPortalPurchaseInvoiceTaxBreakdownDto } from '@api/business-partner-portal/purchase-invoice-tax-breakdown/index.js';
import { BusinessPartnerPortalPurchaseInvoiceTraceDto } from '@api/business-partner-portal/purchase-invoice-trace/index.js';
import { BusinessPartnerPortalSupplierDocumentDto } from '@api/business-partner-portal/supplier-document/index.js';
import { FiscalPositionDto } from '@api/fiscal/position/index.js';
import { WrapperType } from '@aurorajs.dev/core-back';
import { ApiProperty } from '@nestjs/swagger';

export class BusinessPartnerPortalPurchaseInvoiceHeaderDto {
  @ApiProperty({
    type: String,
    description:
      'Unique identifier for the purchase invoice. UUID v4 format, generated automatically on creation. Used as primary key for referencing this invoice across the system and in related modules (invoice lines, payments, accounting entries, expense tracking).',
  })
  id: string;

  @ApiProperty({
    type: Number,
    description:
      'Auto-incrementing sequential identifier for the purchase invoice. Used for internal ordering, human-readable reference numbers, and optimized queries. Not exposed in external APIs. Provides a stable, predictable identifier for database operations.',
  })
  rowId: number;

  @ApiProperty({
    type: String,
    description:
      'Internal unique invoice number for this purchase invoice in our system. Follows company-specific numbering conventions (e.g., "PINV-2024-001", "PO-INV-00123"). Must be unique across all purchase invoices. Used for internal tracking, accounting, and accounts payable management. Cannot be changed once created to maintain audit integrity. Different from supplierInvoiceNumber which is the supplier\'s reference.',
  })
  invoiceNumber: string;

  @ApiProperty({
    type: String,
    description:
      "Invoice number provided by the supplier/vendor on their invoice document. Used for cross-referencing with supplier records, payment verification, and dispute resolution. NULL indicates supplier number not yet recorded. Should match exactly what appears on the supplier's invoice. Important for reconciliation and communication with suppliers. Indexed for fast lookup when referencing supplier documents.",
  })
  supplierInvoiceNumber?: string;

  @ApiProperty({
    type: String,
    description:
      "Acknowledgement identifier that SAP returns when the portal sends this invoice through the BTP API (PRD F12). It identifies the invoice in SAP and is used for cross-reference queries and audit trails. Distinct from supplierInvoiceNumber, which is the supplier's own reference. NULL until the invoice has been sent to SAP. Indexed for efficient lookup.",
  })
  externalId?: string;

  @ApiProperty({
    type: String,
    description:
      'Foreign key linking to the business partner (supplier/vendor) who issued this invoice. Required field - every purchase invoice must be associated with a supplier. Used to retrieve supplier information, apply supplier-specific terms, and track supplier payment history. Links to the business-partner module. Partner type should typically be SUPPLIER or VENDOR.',
    example: 'ec449203-946d-5608-bf28-eced300c3942',
  })
  businessPartnerId: string;

  @ApiProperty({
    type: () => BusinessPartnerPortalBusinessPartnerDto,
    description: 'BusinessPartnerPortalBusinessPartner [input here api field description]',
  })
  businessPartner?: WrapperType<BusinessPartnerPortalBusinessPartnerDto>;

  @ApiProperty({
    type: String,
    description:
      'Foreign key to the legal entity (receiving company, "sociedad") the invoice is addressed to. NULL when the receiving company is not identified yet. The frozen copy of its fiscal data as printed on the invoice lives in legalEntityLegalName and legalEntityTin; this field stays as the reference to the master record.',
    example: '30f3bfa2-08d5-5c1b-a4a3-bacace167bbb',
  })
  legalEntityId?: string;

  @ApiProperty({
    type: () => BusinessPartnerPortalLegalEntityDto,
    description: 'BusinessPartnerPortalLegalEntity [input here api field description]',
  })
  legalEntity?: WrapperType<BusinessPartnerPortalLegalEntityDto>;

  @ApiProperty({
    type: String,
    description:
      'Fiscal position applied to this invoice, from the fiscal bounded context. It decides the tax treatment of the invoice. Editable per invoice. NULL means no fiscal position has been chosen yet. Constraint avoided to prevent circular dependencies across bounded contexts.',
    example: '4c621470-d105-5248-9c38-634589aa4ef3',
  })
  fiscalPositionId?: string;

  @ApiProperty({
    type: () => FiscalPositionDto,
    description: 'FiscalPosition [input here api field description]',
  })
  fiscalPosition?: WrapperType<FiscalPositionDto>;

  @ApiProperty({
    type: String,
    description:
      'Legal name of the supplier as printed on the invoice. Copy frozen at invoice time, not synchronized with the supplier master. businessPartnerId stays as the reference to the master record. NULL when not captured.',
  })
  supplierLegalName?: string;

  @ApiProperty({
    type: String,
    description:
      'Tax identification number of the supplier as printed on the invoice. Copy frozen at invoice time, not synchronized with the supplier master. businessPartnerId stays as the reference to the master record. NULL when not captured.',
  })
  supplierTin?: string;

  @ApiProperty({
    type: String,
    description:
      'First address line of the supplier as printed on the invoice. Copy frozen at invoice time, not synchronized with the supplier master. NULL when not captured.',
  })
  supplierAddressLine1?: string;

  @ApiProperty({
    type: String,
    description:
      'Second address line of the supplier as printed on the invoice. Copy frozen at invoice time, not synchronized with the supplier master. NULL when not captured.',
  })
  supplierAddressLine2?: string;

  @ApiProperty({
    type: String,
    description:
      'City of the supplier as printed on the invoice. Copy frozen at invoice time, not synchronized with the supplier master. NULL when not captured.',
  })
  supplierCity?: string;

  @ApiProperty({
    type: String,
    description:
      'Postal code of the supplier as printed on the invoice. Copy frozen at invoice time, not synchronized with the supplier master. NULL when not captured.',
  })
  supplierPostalCode?: string;

  @ApiProperty({
    type: String,
    description:
      'Province, state or region of the supplier as printed on the invoice, as free text. Copy frozen at invoice time, not synchronized with the supplier master. NULL when not captured.',
  })
  supplierProvince?: string;

  @ApiProperty({
    type: String,
    description:
      'ISO 3166-1 alpha-2 country code of the supplier as printed on the invoice (e.g., ES, DE, MX). Copy frozen at invoice time, not synchronized with the supplier master. NULL when not captured.',
  })
  supplierCountryCode?: string;

  @ApiProperty({
    type: String,
    description:
      'Legal name of the receiving company as printed on the invoice. Copy frozen at invoice time, not synchronized with the legal entity master. legalEntityId stays as the reference to the master record. NULL when not captured.',
  })
  legalEntityLegalName?: string;

  @ApiProperty({
    type: String,
    description:
      'Tax identification number of the receiving company as printed on the invoice. Copy frozen at invoice time, not synchronized with the legal entity master. legalEntityId stays as the reference to the master record. NULL when not captured.',
  })
  legalEntityTin?: string;

  @ApiProperty({
    type: String,
    description:
      "Date when the supplier issued their invoice. Used for accounting period classification, aging reports, and legal compliance. Should match the date on the supplier's invoice document. Required field. May differ from the date we received or recorded the invoice. Used as reference point for calculating due dates and payment terms.",
  })
  invoiceDate: string;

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
    type: String,
    description:
      'Current lifecycle state of the invoice, a cross-BC relation to automation/state-machine-state, declared without a foreign key constraint (a cross-BC persistence dependency goes through the generated relations only). The state belongs to a category (entry, review, waiting, ready to send, sent, error, archived) that the code reasons on. readOnly: no generic create or update can write it. The create handler sets it through the state machine `enter` port and the transition operation moves it through the `transition` port, both inside the transaction that writes the history row. An invoice in the sent or archived category cannot be edited.',
    example: 'c2442fef-6312-500c-a95d-e14fde523046',
  })
  stateId: string;

  @ApiProperty({
    type: () => AutomationStateMachineStateDto,
    description: 'AutomationStateMachineState [input here api field description]',
  })
  state?: WrapperType<AutomationStateMachineStateDto>;

  @ApiProperty({
    type: Number,
    description:
      'Sum of all line items before taxes and discounts. Calculated automatically from invoice lines (sum of line subtotals). Stored in the invoice currency. Required field, defaults to 0.00 for new invoices. Used as base for tax calculations and for expense categorization. Represents the gross cost of goods/services received.',
  })
  subtotal: number;

  @ApiProperty({
    type: Number,
    description:
      'Total tax amount on the invoice (VAT, sales tax, etc.). Sum of all taxes from invoice lines. Stored in the invoice currency. Required field, defaults to 0.00. Used for tax recovery/deduction, accounting entries, and financial reporting. Tax treatment depends on applicable regulations and company tax status.',
  })
  taxAmount: number;

  @ApiProperty({
    type: Number,
    description:
      'Total discount amount applied by the supplier. Can include line-level discounts and invoice-level discounts (early payment, volume, promotional). Stored in the invoice currency. Required field, defaults to 0.00. Reduces the total amount owed to supplier. Important for cost analysis and supplier performance evaluation.',
  })
  discountAmount: number;

  @ApiProperty({
    type: Number,
    description:
      'Final total amount owed to the supplier. Calculated as: subtotal + taxAmount - discountAmount. Stored in the invoice currency. Required field, defaults to 0.00. This is the amount we must pay. Used in accounts payable, payment processing, cash flow planning, and expense reporting. Indexed for filtering and sorting.',
  })
  totalAmount: number;

  @ApiProperty({
    type: Number,
    description:
      'Amount already paid to the supplier. Accumulated from payment transactions. Stored in the invoice currency. Required field, defaults to 0.00 for new invoices. Used to calculate outstanding balance (totalAmount - paidAmount). Important for cash flow tracking.',
  })
  paidAmount: number;

  @ApiProperty({
    type: String,
    description:
      'ISO 4217 code of the currency read from the invoice (e.g., USD, EUR, GBP, MXN). All monetary amounts of the invoice are stored in this currency; there is no currency conversion. Required field, no default: it is always taken from the invoice. Must be a valid currency code.',
  })
  currencyCode: string;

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
    type: () => BusinessPartnerPortalPaymentMethodDto,
    description: 'BusinessPartnerPortalPaymentMethod [input here api field description]',
  })
  paymentMethod?: WrapperType<BusinessPartnerPortalPaymentMethodDto>;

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
    type: () => [BusinessPartnerPortalPurchaseInvoicePositionDto],
    description:
      'One-to-many relationship with purchase invoice positions. Each invoice contains one or more positions representing products, services, or expenses received from the supplier. NULL or empty is invalid for a complete invoice (at least one position is required). Positions contain detailed information about quantities, prices, taxes, and expense categories. Used to calculate invoice totals and provide itemized expense tracking.',
  })
  positions?: WrapperType<BusinessPartnerPortalPurchaseInvoicePositionDto>[];

  @ApiProperty({
    type: () => [BusinessPartnerPortalPurchaseInvoiceTaxBreakdownDto],
    description:
      'One-to-many relationship with the tax breakdown of the invoice: one row per tax of the tax table printed on the paper invoice (rate, taxable base, tax amount). Independent of the taxes of each position. NULL or empty when the invoice shows no tax table or the extraction does not detect it.',
  })
  taxBreakdowns?: WrapperType<BusinessPartnerPortalPurchaseInvoiceTaxBreakdownDto>[];

  @ApiProperty({
    type: () => [BusinessPartnerPortalPurchaseInvoiceTraceDto],
    description:
      'One-to-many relationship with the trace of the invoice: one row per event that happened to it other than its state changes, such as each action the rules engine executed. Append-only and written by internal code, never through the API. NULL or empty when nothing has been traced yet. Used in the invoice detail, merged with the state history, to show everything that happened to the invoice in time order.',
  })
  traces?: WrapperType<BusinessPartnerPortalPurchaseInvoiceTraceDto>[];

  @ApiProperty({
    type: () => [AutomationStateMachineHistoryDto],
    description:
      'One-to-many navigation to the state history of the invoice, which the automation state machine writes on entry and on every transition. The invoice reads its own history through this navigation; the automation bounded context knows nothing about it. No foreign key: itemId on the history row is a soft reference to this invoice, so it carries no constraint. Used in the invoice detail to show the state changes next to the trace.',
  })
  stateHistories?: WrapperType<AutomationStateMachineHistoryDto>[];

  @ApiProperty({
    type: () => BusinessPartnerPortalSupplierDocumentDto,
    description:
      'Inverse 1:1 navigation to the supplier-document that originated this purchase invoice. The foreign key lives on the supplier-document side (purchaseInvoiceHeaderId); this side only declares read navigation, no FK column. NULL when no supplier document is linked to this invoice (e.g., invoices entered manually, not sourced from an uploaded document). Enforced 1:1 by a unique index on supplier-document.purchaseInvoiceHeaderId. Used in the invoice detail to view and open the original document (number, status, and its uploaded file).',
  })
  supplierDocument?: WrapperType<BusinessPartnerPortalSupplierDocumentDto>;

  @ApiProperty({
    type: Object,
    description:
      'Fallback plan for non-standard invoice fields that have no dedicated column. No code reads or writes it while custom fields are the active path (see T-165 and T-166). NULL by default.',
  })
  meta?: any;

  @ApiProperty({
    type: String,
    description:
      'Timestamp when the purchase invoice was created in our system. Automatically set on record creation. Part of the audit trail for tracking invoice processing workflow. Used for reporting on invoice receipt patterns, processing delays, and accounts payable performance metrics.',
  })
  createdAt?: string;

  @ApiProperty({
    type: String,
    description:
      'Timestamp of the last modification to this purchase invoice. Automatically updated on any field change. Used for tracking invoice data evolution, cache invalidation, audit compliance, and workflow monitoring. Important for identifying pending approvals and ensuring timely processing.',
  })
  updatedAt?: string;

  @ApiProperty({
    type: String,
    description:
      'Legacy soft delete timestamp kept for schema consistency. Deletes in this platform are physical and no code reads or writes this column.',
  })
  deletedAt?: string;
}
