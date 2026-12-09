/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/purchase-invoice-tax-breakdown.module.yaml
 */
import { BusinessPartnerPortalPurchaseInvoiceHeaderDto } from '@api/business-partner-portal/purchase-invoice-header/index.js';
import { FiscalTaxDto } from '@api/fiscal/tax/index.js';
import { WrapperType } from '@aurorajs.dev/core-back';
import { ApiProperty } from '@nestjs/swagger';

export class BusinessPartnerPortalPurchaseInvoiceTaxBreakdownDto {
  @ApiProperty({
    type: String,
    description:
      'Unique identifier for the tax breakdown row. UUID v4 format, generated automatically on creation. Used as primary key for referencing this tax breakdown row.',
  })
  id: string;

  @ApiProperty({
    type: Number,
    description:
      'Auto-incrementing sequential identifier for the tax breakdown row. Used for internal ordering, human-readable reference numbers, and optimized queries. Not exposed in external APIs. Provides a stable, predictable identifier for database operations.',
  })
  rowId: number;

  @ApiProperty({
    type: String,
    description:
      'Foreign key linking to the parent purchase invoice header. Required field - every tax breakdown row belongs to one invoice. An invoice may carry several rows (e.g., VAT at 21%, VAT at 10% and a withholding).',
    example: '37ced715-d197-5a83-b1f4-24c3f9e0964c',
  })
  purchaseInvoiceHeaderId: string;

  @ApiProperty({
    type: () => BusinessPartnerPortalPurchaseInvoiceHeaderDto,
    description: 'BusinessPartnerPortalPurchaseInvoiceHeader [input here api field description]',
  })
  purchaseInvoiceHeader?: WrapperType<BusinessPartnerPortalPurchaseInvoiceHeaderDto>;

  @ApiProperty({
    type: String,
    description:
      'Foreign key to the entry of the tax catalog (fiscal/tax) that matches the tax read from the invoice. NULL when the tax read from the invoice does not match the catalog (yet); a reviewer can assign it later without changing the read data (label, percentage, base, amount). The category of the catalog entry says how the tax works, e.g., PASS_THROUGH for a pass-through expense (suplido).',
    example: 'c8fb0246-9ce2-5c90-8194-5844c64e35ef',
  })
  taxId?: string;

  @ApiProperty({
    type: () => FiscalTaxDto,
    description: 'FiscalTax [input here api field description]',
  })
  tax?: WrapperType<FiscalTaxDto>;

  @ApiProperty({
    type: String,
    description:
      'Tax text as printed on the invoice (e.g., "IVA 21%"), whether or not it matches an entry of the tax catalog. NULL when the invoice shows no text for the tax or the extraction does not detect it.',
  })
  label?: string;

  @ApiProperty({
    type: Number,
    description:
      'Tax rate as printed on the invoice (e.g., 21.00 for 21%). Together with the company, it is what the SAP of the client uses to deduce the tax code. NULL when the invoice shows no rate for the tax or the extraction does not detect it.',
  })
  percentage?: number;

  @ApiProperty({
    type: Number,
    description:
      'Taxable base printed on the invoice for this tax, in the invoice currency. NULL when the invoice shows no base for the tax or the extraction does not detect it. Final invoice figure in cents, as the invoice prints it: read from the invoice or derived once from the lines and rounded; no line calculation starts from it.',
  })
  base?: number;

  @ApiProperty({
    type: Number,
    description:
      'Tax amount as printed on the invoice, in the invoice currency. NULL when the invoice shows no amount for the tax or the extraction does not detect it. Final invoice figure in cents, as the invoice prints it: read from the invoice or derived once from the lines and rounded; no line calculation starts from it.',
  })
  amount?: number;

  @ApiProperty({
    type: String,
    description:
      'Timestamp when the tax breakdown row was created. Automatically set on record creation. Part of the audit trail for tracking tax entry and processing.',
  })
  createdAt?: string;

  @ApiProperty({
    type: String,
    description:
      'Timestamp of the last modification to this tax breakdown row. Automatically updated on any field change. Used for tracking evolution, cache invalidation, and audit compliance, e.g., when a reviewer assigns the catalog tax.',
  })
  updatedAt?: string;
}
