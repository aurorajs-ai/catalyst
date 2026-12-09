/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/business-partner.module.yaml
 */
import { WrapperType } from '@aurorajs.dev/core-back';
import { ApiProperty } from '@nestjs/swagger';

/* #region customizations */
// MANUALLY MAINTAINED (design D4, task 3.1) — mirrors the `extend input` on
// BusinessPartnerPortalCreateBusinessPartnerInput
// (business-partner-portal-business-partner-tenant.graphql). Transient: seeds
// the child IamTenant, never persisted as a business-partner column.
export class BusinessPartnerPortalBusinessPartnerTenantGroupDto {
  @ApiProperty({ type: String, description: 'Client-generated id for the child IamTenant.' })
  id: string;

  @ApiProperty({
    type: String,
    description: 'Company name — lives on the IamTenant, not on business-partner.',
  })
  name: string;

  @ApiProperty({ type: String, description: 'Optional tenant code.' })
  code?: string;

  @ApiProperty({ type: Boolean, description: 'Tenant active flag. Defaults to true when omitted.' })
  isActive?: boolean;
}
/* #endregion customizations */

export class BusinessPartnerPortalCreateBusinessPartnerDto {
  /* #region customizations */
  @ApiProperty({
    type: () => BusinessPartnerPortalBusinessPartnerTenantGroupDto,
    description:
      'Nested tenant group (design D4): seeds the child IamTenant atomically with this create. Required.',
  })
  tenant: WrapperType<BusinessPartnerPortalBusinessPartnerTenantGroupDto>;
  /* #endregion customizations */

  @ApiProperty({
    type: String,
    description:
      'Unique identifier for the business partner. UUID v4 format, generated automatically on creation. Used as primary key for referencing this partner across the system and in all related modules (contacts, payment methods).',
  })
  id: string;

  @ApiProperty({
    type: String,
    description:
      'Foreign key reference to the IAM tenant that owns this business partner. One-to-one relationship — each business partner belongs to exactly one tenant for multi-tenancy data isolation. Required field. Constraint avoided to prevent circular dependencies across bounded contexts (iam ↔ business-partner-portal).',
    example: 'b90b3391-780a-5e2b-b36b-d08548e79a7a',
  })
  tenantId: string;

  @ApiProperty({
    type: String,
    description:
      'External system identifier for the business partner. Used to link this record to the source ERP system (e.g., customer/vendor number in SAP, Oracle, or Dynamics). Enables bidirectional synchronization with external systems. NULL indicates standalone operation without ERP integration. Example: "CUST-00012345" or "0000001234" (SAP customer number).',
  })
  externalId?: string;

  @ApiProperty({
    type: Array,
    description:
      'Classification of the business partner relationship. CUSTOMER: Buys products/services. SUPPLIER: Provides goods to the company. VENDOR: Provides services to the company. AFFILIATE: Marketing or referral partner. PARTNER: Strategic business partner. OTHER: Any other relationship type. Used to filter partners and apply specific business rules based on relationship type.',
  })
  type: string[];

  @ApiProperty({
    type: String,
    description:
      'Tax identification number or VAT number for the business partner. Format varies by country (e.g., EIN in US, VAT in EU, RFC in Mexico). Used for tax reporting, invoice generation, and legal compliance. NULL indicates no tax ID registered (may be required based on business rules). Must be validated against country-specific formats where applicable.',
  })
  tin?: string;

  @ApiProperty({
    type: String,
    description:
      'Default fiscal position applied to the purchase invoices received from this supplier, from the fiscal bounded context. It is the fiscal relation between the company and this supplier, and it decides the tax treatment of every invoice the supplier issues. The country of the supplier and of the company cannot tell it: a self-employed professional with withholding and a company, a reverse-charge subcontractor and one without reverse charge, or an intra-community supplier with and without VIES registration share the same countries but need different fiscal positions. Without a default, the reviewer corrects the fiscal position in the header by hand on every invoice of the same supplier. Mirrors FacturaDirecta Contact.fiscalPositions.purchases. Portal-owned: the SAP synchronization never writes nor clears it, only users of the portal set it. Purchases only, there is no sales counterpart. NULL means the supplier has no default and the fiscal position is chosen per invoice. Constraint avoided to prevent circular dependencies across bounded contexts.',
    example: '31ae6da9-a70b-5b92-9284-655f8a228130',
  })
  purchasesFiscalPositionId?: string;

  @ApiProperty({
    type: String,
    description:
      'Primary email address for official communications with the business partner. Used for sending invoices, contracts, notifications, and general correspondence. Should be a valid business email address. NULL indicates no email on record. Not necessarily the email of a specific contact person (use partner-contact for that).',
  })
  email?: string;

  @ApiProperty({
    type: String,
    description:
      'Official website URL of the business partner. Used for reference and due diligence. Should be a complete URL including protocol (e.g., https://example.com). NULL indicates no website on record. Not validated for accessibility but should be a well-formed URL.',
  })
  website?: string;

  @ApiProperty({
    type: String,
    description: 'phone [input here api field description]',
  })
  phone?: string;

  @ApiProperty({
    type: String,
    description: 'phoneCountryPrefix [input here api field description]',
  })
  phoneCountryPrefix?: string;

  @ApiProperty({
    type: String,
    description: 'phoneSanitized [input here api field description]',
  })
  phoneSanitized?: string;

  @ApiProperty({
    type: [String],
    description:
      "Many-to-many relationship with the legal entities (companies of the holding) this supplier is assigned to. SAP owns the assignment: the daily provider sync (F11) casts each business partner's SAP company codes against this bounded context's legal entities and writes this pivot. The \"supplier belongs to legal entity\" condition of the invoice rules engine (F7/F8) and the company's own configuration screen (F13) both read it. Managed through the business_partner_portal_business_partner_legal_entity pivot table. Required: every business partner must be assigned to at least one legal entity.",
  })
  legalEntityIds: string[];

  @ApiProperty({
    type: Object,
    description: 'meta [input here api field description]',
  })
  meta?: any;
}
