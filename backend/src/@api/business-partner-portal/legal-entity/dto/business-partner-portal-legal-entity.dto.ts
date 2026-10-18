/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/legal-entity.aurora.yaml
 */
import { BusinessPartnerPortalBusinessPartnerDto } from '@api/business-partner-portal/business-partner/index.js';
import { BusinessPartnerPortalLegalEntityContactDto } from '@api/business-partner-portal/legal-entity-contact/index.js';
import { BusinessPartnerPortalLegalEntityExtractionFieldDto } from '@api/business-partner-portal/legal-entity-extraction-field/index.js';
import { CommonAdministrativeAreaLevel1Dto } from '@api/common/administrative-area-level-1/index.js';
import { CommonAdministrativeAreaLevel2Dto } from '@api/common/administrative-area-level-2/index.js';
import { CommonAdministrativeAreaLevel3Dto } from '@api/common/administrative-area-level-3/index.js';
import { CommonCountryDto } from '@api/common/country/index.js';
import { BusinessPartnerPortalLegalEntityMailboxProviderEnum } from '@api/graphql.js';
import { WrapperType } from '@aurorajs.dev/core-back';
import { ApiProperty } from '@nestjs/swagger';

export class BusinessPartnerPortalLegalEntityDto {
  @ApiProperty({
    type: String,
    description:
      'Unique identifier for the legal entity. UUID v4 format, generated automatically on creation.Used as primary key for referencing this legal entity across the system, notably from invoiceheaders as the issuing/receiving company.',
  })
  id: string;

  @ApiProperty({
    type: Number,
    description:
      'Auto-incrementing sequential identifier for the legal entity. Used for internal ordering,human-readable reference numbers, and optimized queries. Not exposed in external APIs.',
  })
  rowId: number;

  @ApiProperty({
    type: String,
    description:
      'Internal, human-facing business key of the legal entity within the portal (e.g., "ES-MAD-01"). Chosen by the portal, not by SAP — it does not represent the SAP company code (see externalId for that). Used as the readable identifier in listings and manual document assignment.',
  })
  code: string;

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
  name: string;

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
  tin: string;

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
  countryId: string;

  @ApiProperty({
    type: () => CommonCountryDto,
    description: 'CommonCountry [input here api field description]',
  })
  country?: WrapperType<CommonCountryDto>;

  @ApiProperty({
    type: String,
    description:
      "Foreign key reference to the first-level administrative division (state, province, region) of the legal entity's registered legal address, from the common bounded context. Links to common/administrative-area-level-1 module for standardized data. Constraint avoided to prevent circular dependencies across bounded contexts. NULL indicates not specified or not applicable.",
    example: '7be2de38-b26b-5549-ba9e-8d04d32b1e03',
  })
  administrativeAreaLevel1Id?: string;

  @ApiProperty({
    type: () => CommonAdministrativeAreaLevel1Dto,
    description: 'CommonAdministrativeAreaLevel1 [input here api field description]',
  })
  administrativeAreaLevel1?: WrapperType<CommonAdministrativeAreaLevel1Dto>;

  @ApiProperty({
    type: String,
    description:
      "Foreign key reference to the second-level administrative division (county, district, comarca) of the legal entity's registered legal address, from the common bounded context. Links to common/administrative-area-level-2 module for standardized data. Constraint avoided to prevent circular dependencies across bounded contexts. NULL indicates not specified or not applicable.",
    example: '58a6f3b7-7a2f-56e4-82bf-e482a0bd2547',
  })
  administrativeAreaLevel2Id?: string;

  @ApiProperty({
    type: () => CommonAdministrativeAreaLevel2Dto,
    description: 'CommonAdministrativeAreaLevel2 [input here api field description]',
  })
  administrativeAreaLevel2?: WrapperType<CommonAdministrativeAreaLevel2Dto>;

  @ApiProperty({
    type: String,
    description:
      "Foreign key reference to the third-level administrative division (municipality, township, city district) of the legal entity's registered legal address, from the common bounded context. Links to common/administrative-area-level-3 module for standardized data. Constraint avoided to prevent circular dependencies across bounded contexts. NULL indicates not specified or not applicable.",
    example: 'e223b857-d420-524f-b91e-04f82b9e52f1',
  })
  administrativeAreaLevel3Id?: string;

  @ApiProperty({
    type: () => CommonAdministrativeAreaLevel3Dto,
    description: 'CommonAdministrativeAreaLevel3 [input here api field description]',
  })
  administrativeAreaLevel3?: WrapperType<CommonAdministrativeAreaLevel3Dto>;

  @ApiProperty({
    enum: BusinessPartnerPortalLegalEntityMailboxProviderEnum,
    description:
      'Mail provider that hosts mailboxAddress, chosen by the administrator for THIS legal entity. It tells the mailbox port which adapter reads the mailbox and therefore which format mailboxCredentials must follow: MICROSOFT_365 (Microsoft Graph application credentials) or IMAP (host, port and login of an IMAP server). NULL means no provider is configured yet, so the legal entity cannot be read and its configuration is incomplete.',
  })
  mailboxProvider?: BusinessPartnerPortalLegalEntityMailboxProviderEnum;

  @ApiProperty({
    type: String,
    description:
      'E-mail address of the mailbox where this legal entity receives supplier invoices. Read by the automatic invoice ingestion process. NULL means the legal entity does not receive invoices by mail yet, and the ingestion process skips it.',
  })
  mailboxAddress?: string;

  @ApiProperty({
    type: String,
    description:
      'Secret the platform presents to the mail provider (mailboxProvider) to read mailboxAddress. Opaque to this module — its internal format belongs to the mailbox adapter that consumes it. Encrypted at rest, never returned by any read, decrypted only server-side by the ingestion process and by the mailbox connection test.',
  })
  mailboxCredentials?: string;

  @ApiProperty({
    type: Boolean,
    description:
      'True when the legal entity has everything the automatic invoice flow needs: externalId, mailboxProvider, mailboxAddress and mailboxCredentials all present. Maintained by the create and update-by-id handlers, never supplied by the client. It is also set to false by the mailbox ingestion job when the mail provider rejects the stored credentials; it returns to true when the legal entity is saved again (the handler recomputes it) or when a mailbox connection test succeeds. Drives the incomplete-configuration indicator and lets ingestion skip incomplete companies.',
  })
  isConfigurationComplete: boolean;

  @ApiProperty({
    type: Boolean,
    description:
      'By default, an invoice whose tax line (read by the extraction) does not match the fiscal tax catalog goes to manual review (PRD F4): an ERP that does not compute taxes itself needs the tax code to be resolved first. An ERP that instead derives the tax indicator from the legal entity plus the rate (e.g., some SAP setups) does not need that match, so this legal entity may opt in to send such invoices anyway. The rule that reads this flag is implemented in task T-148; this field only carries the configuration.',
  })
  sendWithUnmatchedTaxes: boolean;

  @ApiProperty({
    type: Number,
    description:
      'Absolute amount, in the invoice currency, accepted as a rounding difference when checking each tax row of an invoice (tax amount = base × rate). Configurable per legal entity because different source ERPs round tax lines differently.',
  })
  rowAmountTolerance: number;

  @ApiProperty({
    type: Number,
    description:
      "Absolute amount, in the invoice currency, accepted as a rounding difference when checking the document-level sums. Larger than rowAmountTolerance because rounding error accumulates across the invoice's lines.",
  })
  totalAmountTolerance: number;

  @ApiProperty({
    type: Boolean,
    description:
      'Indicates whether the legal entity is operational. Inactive entities are preserved forhistorical documents but cannot be assigned to new invoices or configurations. Used to retirecompanies after mergers or closures without losing document history.',
  })
  isActive: boolean;

  @ApiProperty({
    type: () => [BusinessPartnerPortalBusinessPartnerDto],
    description:
      "Inverse many-to-many relationship exposing which suppliers (business partners) are assigned to this legal entity. Populated by the same SAP provider sync (F11) that owns the assignment from the business-partner side, and edited here so the company's configuration screen (F13) can show and correct its own supplier assignment. NULL or empty indicates no supplier assigned to this company yet.",
  })
  businessPartners?: WrapperType<BusinessPartnerPortalBusinessPartnerDto>[];

  @ApiProperty({
    type: Object,
    description:
      'Free-form extension attributes for customer-specific or ERP-specific data that does notwarrant a dedicated column (e.g., fiscal year variant, chart of accounts code). Not queryablethrough indexed filters; promote a key to a real column when it becomes load-bearing.',
  })
  meta?: any;

  @ApiProperty({
    type: () => [BusinessPartnerPortalLegalEntityContactDto],
    description:
      "One-to-many relationship with the legal entity's contacts (PRD F13). Each contact is arecipient of invoice-processing notices for this legal entity, subscribed to a subset of theclosed notice-type catalog. NULL or empty indicates no contacts registered yet.",
  })
  contacts?: WrapperType<BusinessPartnerPortalLegalEntityContactDto>[];

  @ApiProperty({
    type: () => [BusinessPartnerPortalLegalEntityExtractionFieldDto],
    description:
      "One-to-many relationship with the legal entity's extraction profile rows, the legal-entity level of the extraction profile. Each row configures one dictionary field (required flag, context, admitted values) for the invoices addressed to this legal entity and replaces the global row of that field whole. NULL or empty indicates the legal entity adds nothing to the global profile.",
  })
  extractionFields?: WrapperType<BusinessPartnerPortalLegalEntityExtractionFieldDto>[];

  @ApiProperty({
    type: String,
    description:
      'Timestamp when the legal entity record was created. Automatically set on record creation.Part of the audit trail of master data.',
  })
  createdAt?: string;

  @ApiProperty({
    type: String,
    description:
      'Timestamp of the last modification to this legal entity record. Automatically updated on anyfield change. Used for audit compliance and ERP synchronization deltas.',
  })
  updatedAt?: string;

  @ApiProperty({
    type: String,
    description:
      'Soft delete timestamp. NULL indicates an active record. When set, the legal entity is hiddenfrom normal queries but preserved because historical invoices must keep referencing it.',
  })
  deletedAt?: string;
}
