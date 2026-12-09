/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/business-partner.module.yaml
 */
import { BusinessPartnerPortalLegalEntityDto } from '@api/business-partner-portal/legal-entity/index.js';
import { BusinessPartnerPortalPartnerAddressDto } from '@api/business-partner-portal/partner-address/index.js';
import { BusinessPartnerPortalPartnerContactDto } from '@api/business-partner-portal/partner-contact/index.js';
import { BusinessPartnerPortalPartnerExtractionFieldDto } from '@api/business-partner-portal/partner-extraction-field/index.js';
import { BusinessPartnerPortalPartnerPaymentMethodDto } from '@api/business-partner-portal/partner-payment-method/index.js';
import { FiscalPositionDto } from '@api/fiscal/position/index.js';
import { IamTenantDto } from '@api/iam/tenant/index.js';
import { WrapperType } from '@aurorajs.dev/core-back';
import { ApiProperty } from '@nestjs/swagger';

export class BusinessPartnerPortalBusinessPartnerDto {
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
    type: () => IamTenantDto,
    description:
      'Foreign key reference to the IAM tenant that owns this business partner. One-to-one relationship — each business partner belongs to exactly one tenant for multi-tenancy data isolation. Required field. Constraint avoided to prevent circular dependencies across bounded contexts (iam ↔ business-partner-portal).',
  })
  tenant?: WrapperType<IamTenantDto>;

  @ApiProperty({
    type: Number,
    description:
      'Auto-incrementing sequential identifier for the business partner. Used for internal ordering, human-readable reference numbers, and optimized queries. Not exposed in external APIs. Provides a stable, predictable identifier for database operations.',
  })
  rowId: number;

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
    type: Array,
    description:
      'System-computed comparison keys of `tin`: the tin upper-cased without any character outside A-Z and 0-9, plus the same value without its first two characters when both are letters (a country prefix). NULL when `tin` is NULL or has no letter or digit. Maintained by the create and update handlers, never client-writable. GIN-indexed so the invoice identification finds a supplier by tax id with an array-overlap (&&) search instead of a scan.',
  })
  tinKeys?: string[];

  @ApiProperty({
    type: String,
    description:
      'Default fiscal position applied to the purchase invoices received from this supplier, from the fiscal bounded context. It is the fiscal relation between the company and this supplier, and it decides the tax treatment of every invoice the supplier issues. The country of the supplier and of the company cannot tell it: a self-employed professional with withholding and a company, a reverse-charge subcontractor and one without reverse charge, or an intra-community supplier with and without VIES registration share the same countries but need different fiscal positions. Without a default, the reviewer corrects the fiscal position in the header by hand on every invoice of the same supplier. Mirrors FacturaDirecta Contact.fiscalPositions.purchases. Portal-owned: the SAP synchronization never writes nor clears it, only users of the portal set it. Purchases only, there is no sales counterpart. NULL means the supplier has no default and the fiscal position is chosen per invoice. Constraint avoided to prevent circular dependencies across bounded contexts.',
    example: '31ae6da9-a70b-5b92-9284-655f8a228130',
  })
  purchasesFiscalPositionId?: string;

  @ApiProperty({
    type: () => FiscalPositionDto,
    description: 'FiscalPosition [input here api field description]',
  })
  purchasesFiscalPosition?: WrapperType<FiscalPositionDto>;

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
    type: () => [BusinessPartnerPortalPartnerContactDto],
    description:
      'One-to-many relationship with partner contacts. Represents all contact persons associated with this business partner. Each partner can have multiple contacts (e.g., sales representative, technical contact, billing contact). NULL or empty indicates no contacts registered. Used to manage communication channels and relationship points with the partner organization.',
  })
  contacts?: WrapperType<BusinessPartnerPortalPartnerContactDto>[];

  @ApiProperty({
    type: () => [BusinessPartnerPortalPartnerExtractionFieldDto],
    description:
      "One-to-many relationship with the supplier's extraction profile rows, the most specific level of the extraction profile. Each row configures one dictionary field (required flag, context, admitted values) for the invoices of this supplier and replaces the legal-entity and global rows of that field whole. NULL or empty indicates the supplier adds nothing to the less specific levels.",
  })
  extractionFields?: WrapperType<BusinessPartnerPortalPartnerExtractionFieldDto>[];

  @ApiProperty({
    type: () => [BusinessPartnerPortalPartnerAddressDto],
    description:
      'One-to-many relationship with partner addresses. Represents all physical locations of this business partner (billing, shipping, office, warehouse). The address of type BILLING is the billing address of the partner. NULL or empty indicates no addresses registered.',
  })
  addresses?: WrapperType<BusinessPartnerPortalPartnerAddressDto>[];

  @ApiProperty({
    type: () => [BusinessPartnerPortalPartnerPaymentMethodDto],
    description:
      'One-to-many relationship with partner payment methods. Represents all configured payment methods of this business partner, used both to collect from and to pay the partner (bank accounts, credit cards, payment gateways). Each partner can have multiple partner payment methods for different payment scenarios. NULL or empty indicates no partner payment methods configured. Used during payment processing and invoice generation.',
  })
  partnerPaymentMethods?: WrapperType<BusinessPartnerPortalPartnerPaymentMethodDto>[];

  @ApiProperty({
    type: () => [BusinessPartnerPortalLegalEntityDto],
    description:
      "Many-to-many relationship with the legal entities (companies of the holding) this supplier is assigned to. SAP owns the assignment: the daily provider sync (F11) casts each business partner's SAP company codes against this bounded context's legal entities and writes this pivot. The \"supplier belongs to legal entity\" condition of the invoice rules engine (F7/F8) and the company's own configuration screen (F13) both read it. Managed through the business_partner_portal_business_partner_legal_entity pivot table. Required: every business partner must be assigned to at least one legal entity.",
  })
  legalEntities: WrapperType<BusinessPartnerPortalLegalEntityDto>[];

  @ApiProperty({
    type: Object,
    description: 'meta [input here api field description]',
  })
  meta?: any;

  @ApiProperty({
    type: String,
    description:
      'Timestamp when the business partner record was created. Automatically set on record creation. Part of the audit trail for tracking partner lifecycle and onboarding history. Used for reporting on partner acquisition patterns.',
  })
  createdAt?: string;

  @ApiProperty({
    type: String,
    description:
      'Timestamp of the last modification to this business partner record. Automatically updated on any field change. Used for tracking partner data evolution, cache invalidation, and audit compliance. Important for monitoring partner data quality and identifying stale records.',
  })
  updatedAt?: string;

  @ApiProperty({
    type: String,
    description:
      'Soft delete timestamp. NULL indicates an active partner. When set, the partner is hidden from normal queries but preserved for audit purposes and historical data integrity. Deleted partners cannot be used in new transactions but existing relationships and history remain accessible. Used for compliance with data retention policies while maintaining referential integrity.',
  })
  deletedAt?: string;
}
