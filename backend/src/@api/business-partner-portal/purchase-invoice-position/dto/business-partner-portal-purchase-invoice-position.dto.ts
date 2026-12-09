/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/purchase-invoice-position.module.yaml
 */
import { BusinessPartnerPortalPurchaseInvoiceHeaderDto } from '@api/business-partner-portal/purchase-invoice-header/index.js';
import { BusinessPartnerPortalPurchaseInvoicePositionTaxDto } from '@api/business-partner-portal/purchase-invoice-position-tax/index.js';
import { WrapperType } from '@aurorajs.dev/core-back';
import { ApiProperty } from '@nestjs/swagger';

export class BusinessPartnerPortalPurchaseInvoicePositionDto {
  @ApiProperty({
    type: String,
    description:
      'Unique identifier for the purchase invoice position. UUID v4 format, generated automatically on creation. Used as primary key for referencing this position across the system and in related operations (accounting entries, expense tracking, inventory receiving, reporting).',
  })
  id: string;

  @ApiProperty({
    type: Number,
    description:
      'Auto-incrementing sequential identifier for the purchase invoice position. Used for internal ordering, human-readable reference numbers, and optimized queries. Not exposed in external APIs. Provides a stable, predictable identifier for database operations.',
  })
  rowId: number;

  @ApiProperty({
    type: String,
    description:
      'Foreign key linking to the parent purchase invoice header. Required field - every position must belong to an invoice. Used to group positions by invoice, calculate invoice totals, and maintain referential integrity. Links to the purchase-invoice-header module. Deleting an invoice should cascade delete or handle its positions appropriately.',
    example: '37ced715-d197-5a83-b1f4-24c3f9e0964c',
  })
  purchaseInvoiceHeaderId: string;

  @ApiProperty({
    type: () => BusinessPartnerPortalPurchaseInvoiceHeaderDto,
    description: 'BusinessPartnerPortalPurchaseInvoiceHeader [input here api field description]',
  })
  purchaseInvoiceHeader?: WrapperType<BusinessPartnerPortalPurchaseInvoiceHeaderDto>;

  @ApiProperty({
    type: Number,
    description:
      "Sequential position number within the invoice (1, 2, 3, etc.). Used for display order and reference in communications and accounting. Required field. Should be unique within the same invoice. Helps staff identify specific positions when processing, reviewing, or querying the invoice. Typically matches the line numbering on the supplier's invoice document.",
  })
  positionNumber: number;

  @ApiProperty({
    type: String,
    description:
      'Description of the product, service, or expense for this position. Should match or clarify what the supplier listed on their invoice. Required field. Used for expense tracking, accounting categorization, and reconciliation. May include product name, service description, specifications, or expense type. Max 510 characters to allow detailed descriptions while maintaining indexing efficiency.',
  })
  description: string;

  @ApiProperty({
    type: String,
    description:
      "Product or service code/SKU for this position. May be our internal code or the supplier's product code. Used for inventory receiving, expense categorization, and analytics. NULL indicates a custom item or one-time expense without a standard product code. When set, can be used for automated expense classification and cost analysis. Indexed for fast product-based queries and reporting.",
  })
  productCode?: string;

  @ApiProperty({
    type: Number,
    description:
      'Quantity of items or units received for this position. Supports up to 4 decimal places to handle fractional quantities (e.g., 2.5 hours, 1.75 kg, 0.5 units). Required field, defaults to 1.0000. Used to calculate position subtotal (quantity × unitPrice). Must be greater than zero. For service hours, weight-based pricing, bulk materials, or partial units. Decimal precision allows flexible purchase scenarios.',
  })
  quantity: number;

  @ApiProperty({
    type: Number,
    description:
      'Price per unit in the invoice currency charged by the supplier. Required field, defaults to 0. Used to calculate position subtotal before discounts and taxes (quantity × unitPrice). For a tax-included invoice reading it is the net unit price derived from the printed amount. Used for cost analysis and price variance tracking. Value used in calculations; stored with 4 decimals so that rounding to cents happens once, in the invoice totals.',
  })
  unitPrice: number;

  @ApiProperty({
    type: Number,
    description:
      'Discount percentage applied by the supplier to this position (0.00 to 100.00). Required field, defaults to 0.00 (no discount). Used to calculate discountAmount (subtotalBeforeDiscount × discountPercent / 100). Reflects supplier pricing strategies, volume discounts, or promotional offers. Display as "10%" for 10.00 value. Max 100.00 for full discount (free item or promotional sample).',
  })
  discountPercent: number;

  @ApiProperty({
    type: Number,
    description:
      'Absolute discount amount in the invoice currency. Calculated from discountPercent or entered directly for fixed-amount discounts provided by supplier. Required field, defaults to 0.00. Subtracted from subtotalBeforeDiscount to calculate net subtotal. Used for both percentage-based and fixed-amount discounts. Should not exceed subtotalBeforeDiscount. Important for accurate cost tracking. Value used in calculations; stored with 4 decimals so that rounding to cents happens once, in the invoice totals.',
  })
  discountAmount: number;

  @ApiProperty({
    type: Number,
    description:
      'Position subtotal before discounts and taxes. Calculated as quantity × unitPrice. Required field, defaults to 0.00. Used as the base for applying discounts; the taxes of the position live in its child tax records. Important for expense tracking and cost analysis. This is the gross cost before any adjustments. Part of invoice subtotal calculation. Used for comparing costs across time periods and suppliers. Value used in calculations; stored with 4 decimals so that rounding to cents happens once, in the invoice totals.',
  })
  subtotal: number;

  @ApiProperty({
    type: Number,
    description:
      'Net amount of this position, without taxes (the taxes of the position live in its child tax records, purchase-invoice-position-tax). Required field, defaults to 0.00. When the invoice prints the line amounts with the tax included, the extraction converts them to net (BR-BPP-SUPPLIER-DOCUMENT-018). The sum of the position totals across the invoice should equal the invoice subtotal. Used for displaying itemized costs and calculating the invoice subtotal. Critical for expense reporting. Value used in calculations; stored with 4 decimals so that rounding to cents happens once, in the invoice totals.',
  })
  positionTotal: number;

  @ApiProperty({
    type: String,
    description:
      'Expense category or account code for this position. Used for accounting classification, budget tracking, and financial reporting (e.g., "Office Supplies", "Marketing", "Travel", "Cost of Goods Sold"). NULL indicates category not yet assigned or not applicable. Should align with company chart of accounts. Indexed for fast expense reporting and analysis. Important for budget control and cost allocation.',
  })
  expenseCategory?: string;

  @ApiProperty({
    type: String,
    description:
      'Additional notes or comments about this specific position. Can include receiving notes, quality issues, special conditions, or reconciliation comments. NULL indicates no notes. Internal use only. Used for documentation, issue tracking, and providing context for accounting staff. May reference purchase orders, delivery receipts, or quality inspections.',
  })
  notes?: string;

  @ApiProperty({
    type: () => [BusinessPartnerPortalPurchaseInvoicePositionTaxDto],
    description:
      'One-to-many relationship with the taxes read from the paper invoice for this position (VAT, withholding, pass-through expenses, etc.). A position may carry several taxes, and none when the invoice shows none. A pass-through expense (suplido) is a tax whose catalog entry has category PASS_THROUGH; the position has no separate flag for it. These records are the only source of the taxes of a position.',
  })
  taxes?: WrapperType<BusinessPartnerPortalPurchaseInvoicePositionTaxDto>[];

  @ApiProperty({
    type: Object,
    description:
      'Fallback store for non-standard, client-specific attributes of the position that have no dedicated column. The core never reads or writes it. NULL by default.',
  })
  meta?: any;

  @ApiProperty({
    type: String,
    description:
      'Timestamp when the purchase invoice position was created. Automatically set on record creation. Part of the audit trail for tracking position entry and processing. Used for reporting on data entry patterns, workflow analysis, and identifying processing delays.',
  })
  createdAt?: string;

  @ApiProperty({
    type: String,
    description:
      'Timestamp of the last modification to this purchase invoice position. Automatically updated on any field change. Used for tracking position evolution, cache invalidation, and audit compliance. Important for monitoring invoice changes, corrections, and identifying modifications after initial entry. Critical for approval workflow tracking.',
  })
  updatedAt?: string;

  @ApiProperty({
    type: String,
    description:
      'Soft delete timestamp. NULL indicates an active position. When set, the position is hidden from normal queries but preserved for audit purposes and historical data integrity. Deleted positions are excluded from total calculations. Used for data retention policies while maintaining referential integrity. Typically deleted when parent invoice is deleted or when positions are removed during invoice correction or approval process.',
  })
  deletedAt?: string;
}
