/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/purchase-invoice-position-tax.module.yaml
 */
import { BusinessPartnerPortalPurchaseInvoicePositionDto } from '@api/business-partner-portal/purchase-invoice-position/index.js';
import { FiscalTaxDto } from '@api/fiscal/tax/index.js';
import { WrapperType } from '@aurorajs.dev/core-back';
import { ApiProperty } from '@nestjs/swagger';

export class BusinessPartnerPortalPurchaseInvoicePositionTaxDto {
  @ApiProperty({
    type: String,
    description:
      'Unique identifier for the position tax. UUID v4 format, generated automatically on creation. Used as primary key for referencing this tax record of a position.',
  })
  id: string;

  @ApiProperty({
    type: Number,
    description:
      'Auto-incrementing sequential identifier for the position tax. Used for internal ordering, human-readable reference numbers, and optimized queries. Not exposed in external APIs. Provides a stable, predictable identifier for database operations.',
  })
  rowId: number;

  @ApiProperty({
    type: String,
    description:
      'Foreign key linking to the parent purchase invoice position. Required field - every tax record belongs to one position. A position may carry several taxes (e.g., VAT plus a withholding).',
    example: 'ba20b887-4ba7-536e-96c2-d827facb4e85',
  })
  purchaseInvoicePositionId: string;

  @ApiProperty({
    type: () => BusinessPartnerPortalPurchaseInvoicePositionDto,
    description: 'BusinessPartnerPortalPurchaseInvoicePosition [input here api field description]',
  })
  purchaseInvoicePosition?: WrapperType<BusinessPartnerPortalPurchaseInvoicePositionDto>;

  @ApiProperty({
    type: String,
    description:
      'Foreign key to the entry of the tax catalog (fiscal/tax) that matches the tax read from the invoice. NULL when the tax read from the invoice does not match the catalog (yet); a reviewer can assign it later without changing the read data (label, percentage, amount). The category of the catalog entry says how the tax works, e.g., PASS_THROUGH for a pass-through expense (suplido).',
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
      'Tax amount of the line in the invoice currency, computed as positionTotal × percentage / 100 at 4 decimals. NULL when the position has no tax amount. Value used in calculations; stored with 4 decimals so that rounding to cents happens once, in the invoice totals.',
  })
  amount?: number;

  @ApiProperty({
    type: String,
    description:
      'Timestamp when the position tax was created. Automatically set on record creation. Part of the audit trail for tracking tax entry and processing.',
  })
  createdAt?: string;

  @ApiProperty({
    type: String,
    description:
      'Timestamp of the last modification to this position tax. Automatically updated on any field change. Used for tracking evolution, cache invalidation, and audit compliance, e.g., when a reviewer assigns the catalog tax.',
  })
  updatedAt?: string;
}
