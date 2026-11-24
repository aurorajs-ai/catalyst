/**
 * @aurora-catalyst-generated
 * @source blueprint/fiscal/tax.module.yaml
 */
import { CommonAdministrativeAreaLevel1Dto } from '@api/common/administrative-area-level-1/index.js';
import { CommonCountryDto } from '@api/common/country/index.js';
import { FiscalPositionDto } from '@api/fiscal/position/index.js';
import { FiscalTaxGroupDto } from '@api/fiscal/tax-group/index.js';
import { FiscalTaxCategoryEnum, FiscalTaxScopeEnum } from '@api/graphql.js';
import { WrapperType } from '@aurorajs.dev/core-back';
import { ApiProperty } from '@nestjs/swagger';

export class FiscalTaxDto {
  @ApiProperty({
    type: String,
    description:
      'Unique identifier for the tax. UUID v4 format, generated automatically on creation. Used as primary key for referencing this tax from invoice lines and tax breakdowns.',
  })
  id: string;

  @ApiProperty({
    type: Number,
    description:
      'Auto-incrementing sequential identifier for the tax. Used for internal ordering, human-readable reference, and optimized queries. Provides a stable identifier for database operations and sorting.',
  })
  rowId: number;

  @ApiProperty({
    type: String,
    description:
      'Tax code of this tax in SAP (e.g., "S1"), the same externalId pattern used elsewhere in the platform to mirror an external system\'s own identifier. Sent to SAP on each invoice tax line, because SAP identifies a tax by its own code and not by its percentage. NULL indicates the tax is not yet mapped to a SAP tax code, so an invoice that uses it cannot be sent to SAP.',
  })
  externalId?: string;

  @ApiProperty({
    type: String,
    description:
      'Unique tax code used for identification and system integrations. Should be uppercase and alphanumeric, and should include the country and the side to stay unique across countries and scopes (e.g., "ES_VAT_21_P" and "ES_VAT_21_S", "ES_IRPF_15_P", "PT_VAT_23_P"). Required and unique across all taxes because integrations and matching rules reference the tax by this stable key instead of by its display name.',
  })
  code: string;

  @ApiProperty({
    type: String,
    description:
      'Human-readable name of the tax displayed in user interfaces and reports (e.g., "VAT 21%", "Personal income tax withholding 15%"). Required so users can tell taxes apart in selection lists and on invoices.',
  })
  name: string;

  @ApiProperty({
    type: Number,
    description:
      'Rate of the tax as a percentage of the taxable base (e.g., 21.00 for 21%). Always positive: the sign of the tax on the invoice total comes from the category, not from this value. Supports two decimal places for reduced and surcharge rates (e.g., 5.20, 1.75, 0.26). Required, and one of the keys used to match a tax read from an invoice against this catalog.',
  })
  percentage: number;

  @ApiProperty({
    type: String,
    description:
      'Foreign key reference to the tax group that says WHICH tax this is (e.g., VAT, equivalence surcharge, IGIC, IPSI, personal income tax withholding). The group organizes the tax selector of an invoice line in sections. A master instead of free text, so one group cannot exist under two spellings. The group name is read through this relation and never copied into the tax. Required field.',
    example: '12814e4f-2917-5fb1-9870-dc8ca7fd6ebd',
  })
  taxGroupId: string;

  @ApiProperty({
    type: () => FiscalTaxGroupDto,
    description: 'FiscalTaxGroup [input here api field description]',
  })
  taxGroup?: WrapperType<FiscalTaxGroupDto>;

  @ApiProperty({
    enum: FiscalTaxCategoryEnum,
    description:
      'Functional category that says HOW the tax works, and so how it affects the invoice total and which SAP tax code applies when the percentage alone is ambiguous (the same 0% can be exempt, intra-community or reverse charge). STANDARD_VAT: standard, reduced or super-reduced VAT, IGIC or IPSI, added to the total. EXEMPT_VAT: operation exempt from VAT. INTRA_COMMUNITY: intra-community operation. REVERSE_CHARGE: the buyer settles the tax instead of the seller. EQUIVALENCE_SURCHARGE: equivalence surcharge for retailers, added to the total. WITHHOLDING: personal income tax withholding, subtracted from the total. RENTAL_WITHHOLDING: withholding on urban property rent, subtracted from the total. PASS_THROUGH: reimbursable expenses paid on behalf of a third party, outside the taxable base. EXPORT: sale to a country outside the EU (sales only). EU_CONSUMER_VAT: VAT of the destination country for sales to EU final consumers under OSS (sales only). IMPORT_CUSTOMS: import of goods cleared through customs, VAT paid at customs (purchases only). IMPORT_SERVICES: import of services from outside the EU (purchases only). IMPORT_PENDING_CUSTOMS: import pending customs clearance (purchases only). AGRICULTURE: compensation to farms under the special agriculture regime (purchases only). Required field.',
  })
  category: FiscalTaxCategoryEnum;

  @ApiProperty({
    enum: FiscalTaxScopeEnum,
    description:
      'Side of the business where the tax applies: PURCHASES (input tax, on invoices received from suppliers) or SALES (output tax, on invoices issued to customers). Exactly one side per tax, as in SAP, where each tax code is either input or output tax (field MWART of table T007A) and so has its own code: the same 21% VAT is two taxes, one per side, each with its own externalId. Some categories only exist on one side (e.g., EXPORT only in sales, IMPORT_CUSTOMS only in purchases). Required field.',
  })
  scope: FiscalTaxScopeEnum;

  @ApiProperty({
    type: String,
    description:
      'Foreign key reference to the country that levies this tax, from the common bounded context. Required, because each country has its own taxes and the country is one of the keys used to match a tax read from an invoice. Links to common/country module for standardized country data. Constraint avoided to prevent circular dependencies across bounded contexts.',
    example: '93b33c5f-a6c7-5a32-9949-a3eb775f9f9f',
  })
  countryId: string;

  @ApiProperty({
    type: () => CommonCountryDto,
    description: 'CommonCountry [input here api field description]',
  })
  country?: WrapperType<CommonCountryDto>;

  @ApiProperty({
    type: String,
    description:
      "Foreign key reference to the first-level administrative division (region, state, province) of the country where this tax applies, from the common bounded context (e.g., ES-CN Islas Canarias for IGIC, ES-CE/ES-ML for IPSI, PT-MA/PT-AC for the Madeira/Azores regional VAT). NULL means the tax applies to the whole country, except the territories that have their own tax with a region set. Not the country-level catalog itself: IGIC, IPSI and the Madeira/Azores VAT share their country's ISO code with the mainland, so the country alone cannot tell them apart — the region does. Must belong to the tax's own country; the schema does not enforce this, the YAML only declares the relation. Constraint avoided to prevent circular dependencies across bounded contexts.",
    example: '7be2de38-b26b-5549-ba9e-8d04d32b1e03',
  })
  administrativeAreaLevel1Id?: string;

  @ApiProperty({
    type: () => CommonAdministrativeAreaLevel1Dto,
    description: 'CommonAdministrativeAreaLevel1 [input here api field description]',
  })
  administrativeAreaLevel1?: WrapperType<CommonAdministrativeAreaLevel1Dto>;

  @ApiProperty({
    type: () => [FiscalPositionDto],
    description:
      'Many-to-many relationship defining the fiscal positions this tax is eligible for (e.g., Spanish VAT 21% applies to a national company but not to an intra-community company). It is the configurable form of the rules that invoicing applications apply internally: the fiscal position of an invoice narrows which taxes of the catalog can match its lines. Managed through the tax-position pivot module. NULL or empty indicates a tax not eligible for any fiscal position yet.',
  })
  positions?: WrapperType<FiscalPositionDto>[];

  @ApiProperty({
    type: Boolean,
    description:
      'Indicates whether the tax is currently available for use. When false, the tax should not be offered for new invoices and does not take part in matching, while records that already reference it stay valid. Prefer deactivating over deleting so historical invoices keep their taxes. Required field, defaults to true.',
  })
  isActive: boolean;

  @ApiProperty({
    type: String,
    description:
      'Timestamp when the tax was created. Set automatically on record creation. Part of the audit trail of the catalog.',
  })
  createdAt?: string;

  @ApiProperty({
    type: String,
    description:
      'Timestamp of the last modification to this tax. Updated automatically on any change. Used for audit and for cache invalidation of consumers that read the catalog.',
  })
  updatedAt?: string;

  @ApiProperty({
    type: String,
    description:
      'Deletion timestamp required by the module contract of the framework. NULL indicates the tax has not been deleted. Kept for schema consistency with the rest of the bounded context.',
  })
  deletedAt?: string;
}
