/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/legal-entity.module.yaml
 */
import { ApiProperty } from '@nestjs/swagger';
import { BusinessPartnerPortalLegalEntityCustomFieldValueInputDto } from './business-partner-portal-legal-entity-custom-field-value.dto.js';

export class BusinessPartnerPortalUpdateLegalEntityByIdDto {
  @ApiProperty({
    type: String,
    description:
      'Unique identifier for the legal entity. UUID v4 format, generated automatically on creation.Used as primary key for referencing this legal entity across the system, notably from invoiceheaders as the issuing/receiving company.',
  })
  id: string;

  @ApiProperty({
    type: String,
    description:
      'Internal, human-facing business key of the legal entity within the portal (e.g., "ES-MAD-01"). Chosen by the portal, not by SAP — it does not represent the SAP company code (see externalId for that). Used as the readable identifier in listings and manual document assignment.',
  })
  code?: string;

  @ApiProperty({
    type: String,
    description:
      'Company code of this legal entity in SAP (e.g., "1000"), the same externalId pattern used across this bounded context (see business-partner.externalId). Used to address the company when its invoices are sent to SAP. NULL indicates the legal entity is not yet mapped to a SAP company code.',
  })
  externalId?: string;

  @ApiProperty({
    type: String,
    description:
      'Trade or short name of the legal entity used in listings, selectors, and document headers.May differ from the registered legal name (e.g., "Acme Iberia" vs "Acme Iberia S.L.U.").Indexed to support search by name.',
  })
  name?: string;

  @ApiProperty({
    type: String,
    description:
      'Full registered name of the company as it appears in the commercial registry and on legaldocuments (e.g., "Acme Iberia Sociedad Limitada Unipersonal"). Used for invoice printing andlegal compliance. NULL indicates the trade name is also the legal name.',
  })
  legalName?: string;

  @ApiProperty({
    type: String,
    description:
      'Tax identification number of the legal entity (e.g., NIF/CIF in Spain, VAT number in EU, EINin US). Required because the legal entity is the fiscal party on every invoice it issues orreceives. Format varies by country; must be validated against country-specific formats whereapplicable.',
  })
  tin?: string;

  @ApiProperty({
    type: String,
    description:
      'Commercial registry identification of the company (e.g., registro mercantil entry in Spain,company number in UK). Used on legal documents and for due diligence. NULL indicates theregistration reference is not recorded.',
  })
  registrationNumber?: string;

  @ApiProperty({
    type: String,
    description:
      'First line of the registered legal address (street and number). Printed on invoices as thefiscal address of the entity. Kept as an embedded field instead of a relationship because afull address model (partner-address) is deferred to phase 2; the country and administrativearea still resolve through their own relationships below.',
  })
  addressLine1?: string;

  @ApiProperty({
    type: String,
    description:
      'Second line of the registered legal address (floor, suite, building). Complements addressLine1on printed documents. NULL when a single line is sufficient.',
  })
  addressLine2?: string;

  @ApiProperty({
    type: String,
    description:
      'City or locality of the registered legal address. Used for document printing and fiscalreporting.',
  })
  city?: string;

  @ApiProperty({
    type: String,
    description:
      'Postal code of the registered legal address. Format varies by country. Used for documentprinting and fiscal reporting.',
  })
  postalCode?: string;

  @ApiProperty({
    type: String,
    description:
      "Foreign key reference to the country of the legal entity's registered legal address, from the common bounded context. Required field used for fiscal reporting and invoice printing. Links to common/country module for standardized country data. Constraint avoided to prevent circular dependencies across bounded contexts.",
    example: '93b33c5f-a6c7-5a32-9949-a3eb775f9f9f',
  })
  countryId?: string;

  @ApiProperty({
    type: String,
    description:
      "Foreign key reference to the first-level administrative division (state, province, region) of the legal entity's registered legal address, from the common bounded context. Links to common/administrative-area-level-1 module for standardized data. Constraint avoided to prevent circular dependencies across bounded contexts. NULL indicates not specified or not applicable.",
    example: '7be2de38-b26b-5549-ba9e-8d04d32b1e03',
  })
  administrativeAreaLevel1Id?: string;

  @ApiProperty({
    type: String,
    description:
      "Foreign key reference to the second-level administrative division (county, district, comarca) of the legal entity's registered legal address, from the common bounded context. Links to common/administrative-area-level-2 module for standardized data. Constraint avoided to prevent circular dependencies across bounded contexts. NULL indicates not specified or not applicable.",
    example: '58a6f3b7-7a2f-56e4-82bf-e482a0bd2547',
  })
  administrativeAreaLevel2Id?: string;

  @ApiProperty({
    type: String,
    description:
      "Foreign key reference to the third-level administrative division (municipality, township, city district) of the legal entity's registered legal address, from the common bounded context. Links to common/administrative-area-level-3 module for standardized data. Constraint avoided to prevent circular dependencies across bounded contexts. NULL indicates not specified or not applicable.",
    example: 'e223b857-d420-524f-b91e-04f82b9e52f1',
  })
  administrativeAreaLevel3Id?: string;

  @ApiProperty({
    type: String,
    description:
      'Reference to the mailbox of the platform catalog (tools/mailbox) where this legal entity receives supplier invoices. The automatic invoice ingestion reads that mailbox through its inbound direction; the legal entity stores no provider, address or credentials of its own, and several legal entities may share one mailbox. NULL means the legal entity does not receive invoices by mail yet, and the ingestion process skips it. Real foreign key that restricts deletion: a mailbox in use cannot be deleted. Only mailboxes with an inbound provider are offered by the form.',
    example: '5bcf93ee-3887-57ac-8ed4-5c918a23ae52',
  })
  mailboxId?: string;

  @ApiProperty({
    type: String,
    description:
      "Reference to the file storage of the platform catalog (tools/file-storage) where this legal entity's purchase invoices are archived. The legal entity stores no host, path or credentials of its own. Several legal entities may share one file storage (no unique index). NULL means the legal entity does not archive yet; the archive process then fails the invoice as an incomplete legal entity configuration. Real foreign key that restricts deletion: a file storage in use cannot be deleted.",
    example: '14ed344f-6534-51a0-9f92-6595b55789d8',
  })
  archiveFileStorageId?: string;

  @ApiProperty({
    type: Boolean,
    description:
      'By default, an invoice with a tax row (read by the extraction) that matches no tax of the fiscal catalog of the supplier country (the country of its billing address) goes to manual review (PRD F4): an ERP that does not compute taxes itself needs the tax code to be resolved first. An ERP that instead derives the tax indicator from the legal entity plus the rate (e.g., some SAP setups) does not need that match, so this legal entity may opt in to send such invoices anyway. It covers only the rows with zero catalog candidates; a row with two or more candidates is governed by sendWithAmbiguousTaxes, and the arithmetic findings always go to review. It is meant for when the supplier master data is not precise and what locates it fiscally is missing (a billing address without country or without territory), so its rows do not match the catalog. The rule that reads this flag is BR-BPP-PURCHASE-INVOICE-HEADER-079.',
  })
  sendWithUnmatchedTaxes?: boolean;

  @ApiProperty({
    type: Boolean,
    description:
      'By default, an invoice with a tax row that matches two or more taxes of the fiscal catalog of the supplier country (same rate, several candidates) goes to manual review: the portal cannot choose the tax code on its own. An ERP that derives the tax indicator from the legal entity plus the rate does not need that choice, so this legal entity may opt in to send such invoices anyway; the row then travels to the ERP without a tax code, like an unmatched row. Independent of sendWithUnmatchedTaxes: neither flag implies the other. It covers only the ambiguous rows; the arithmetic findings always go to review. The rule that reads this flag is BR-BPP-PURCHASE-INVOICE-HEADER-079.',
  })
  sendWithAmbiguousTaxes?: boolean;

  @ApiProperty({
    type: Number,
    description:
      'Absolute amount, in the invoice currency, accepted as a rounding difference when checking each tax row of an invoice (tax amount = base × rate). Configurable per legal entity because different source ERPs round tax lines differently.',
  })
  rowAmountTolerance?: number;

  @ApiProperty({
    type: Number,
    description:
      "Absolute amount, in the invoice currency, accepted as a rounding difference when checking the document-level sums. Larger than rowAmountTolerance because rounding error accumulates across the invoice's lines.",
  })
  totalAmountTolerance?: number;

  @ApiProperty({
    type: Boolean,
    description:
      'Indicates whether the legal entity is operational. Inactive entities are preserved forhistorical documents but cannot be assigned to new invoices or configurations. Used to retirecompanies after mergers or closures without losing document history.',
  })
  isActive?: boolean;

  @ApiProperty({
    type: [String],
    description:
      "Inverse many-to-many relationship exposing which suppliers (business partners) are assigned to this legal entity. Populated by the same SAP provider sync (F11) that owns the assignment from the business-partner side, and edited here so the company's configuration screen (F13) can show and correct its own supplier assignment. NULL or empty indicates no supplier assigned to this company yet.",
  })
  businessPartnerIds?: string[];

  @ApiProperty({
    type: Object,
    description:
      'Free-form extension attributes for customer-specific or ERP-specific data that does notwarrant a dedicated column (e.g., fiscal year variant, chart of accounts code). Not queryablethrough indexed filters; promote a key to a real column when it becomes load-bearing.',
  })
  meta?: any;

  @ApiProperty({
    type: [BusinessPartnerPortalLegalEntityCustomFieldValueInputDto],
    description:
      'Custom field values to upsert by definitionId — a null value deletes the persisted row, an omitted definition is left untouched',
    required: false,
  })
  customFieldValues?: BusinessPartnerPortalLegalEntityCustomFieldValueInputDto[];
}
