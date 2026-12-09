/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/partner-address.module.yaml
 */
import { BusinessPartnerPortalBusinessPartnerDto } from '@api/business-partner-portal/business-partner/index.js';
import { CommonAdministrativeAreaLevel1Dto } from '@api/common/administrative-area-level-1/index.js';
import { CommonAdministrativeAreaLevel2Dto } from '@api/common/administrative-area-level-2/index.js';
import { CommonAdministrativeAreaLevel3Dto } from '@api/common/administrative-area-level-3/index.js';
import { CommonCountryDto } from '@api/common/country/index.js';
import { BusinessPartnerPortalPartnerAddressTypeEnum } from '@api/graphql.js';
import { IamTenantDto } from '@api/iam/tenant/index.js';
import { WrapperType } from '@aurorajs.dev/core-back';
import { ApiProperty } from '@nestjs/swagger';

export class BusinessPartnerPortalPartnerAddressDto {
  @ApiProperty({
    type: String,
    description:
      'Unique identifier for the partner address. UUID v4 format, generated automatically on creation. Used as primary key for referencing this address in shipping, billing, and logistics operations.',
  })
  id: string;

  @ApiProperty({
    type: Number,
    description:
      'Auto-incrementing sequential identifier for the partner address. Used for internal ordering, human-readable reference, and optimized queries. Not exposed in external APIs. Provides a stable identifier for database operations.',
  })
  rowId: number;

  @ApiProperty({
    type: String,
    description:
      'Identifier of this address in the source ERP system (the SAP address number of the supplier). Links the projected address to its SAP record so a later synchronization updates it instead of creating a duplicate. NULL for an address created by hand in the portal, which has no SAP counterpart.',
  })
  externalId?: string;

  @ApiProperty({
    type: String,
    description:
      'Foreign key reference to the tenant this address belongs to. Each address is associated with exactly one tenant organization. Required field establishing the many-to-one relationship. Indexed for efficient queries when loading all addresses for a specific tenant. Constraint enforced to maintain referential integrity.',
    example: 'b90b3391-780a-5e2b-b36b-d08548e79a7a',
  })
  tenantId: string;

  @ApiProperty({
    type: () => IamTenantDto,
    description: 'IamTenant [input here api field description]',
  })
  tenant?: WrapperType<IamTenantDto>;

  @ApiProperty({
    type: String,
    description:
      'Foreign key reference to the business partner this address belongs to. Each address is associated with exactly one partner organization. Required field establishing the many-to-one relationship. Indexed for efficient queries when loading all addresses for a specific partner. Constraint enforced to maintain referential integrity.',
    example: 'ec449203-946d-5608-bf28-eced300c3942',
  })
  businessPartnerId: string;

  @ApiProperty({
    type: () => BusinessPartnerPortalBusinessPartnerDto,
    description: 'BusinessPartnerPortalBusinessPartner [input here api field description]',
  })
  businessPartner?: WrapperType<BusinessPartnerPortalBusinessPartnerDto>;

  @ApiProperty({
    enum: BusinessPartnerPortalPartnerAddressTypeEnum,
    description:
      'Classification of the address purpose. BILLING: Address for invoices and financial documents. SHIPPING: Address for delivering goods. OFFICE: General office location. WAREHOUSE: Storage or distribution center. HEADQUARTERS: Main company location. OTHER: Any other address type. Used to select appropriate address for different operations (e.g., invoice generation uses BILLING, delivery uses SHIPPING). Required field.',
  })
  type: BusinessPartnerPortalPartnerAddressTypeEnum;

  @ApiProperty({
    type: String,
    description:
      'User-friendly label or nickname for the address (e.g., "Main Office", "Seattle Warehouse", "European HQ"). Used for quick identification in dropdowns and reports. NULL indicates no label specified (system generates label from type and location). Makes it easier to distinguish between multiple addresses of the same type.',
  })
  label?: string;

  @ApiProperty({
    type: String,
    description:
      'Primary street address line. Should include street number, street name, and any primary location identifiers. Required field for a complete address. Used in shipping labels, maps, and official documents. Example: "123 Main Street" or "Av. Reforma 500, Col. Centro". Cannot be empty.',
  })
  addressLine1: string;

  @ApiProperty({
    type: String,
    description:
      'Secondary street address line for additional location details. Can include apartment/suite/floor numbers, building names, or additional instructions (e.g., "Suite 200", "Building B, 3rd Floor", "c/o Receiving Department"). NULL indicates no additional address details needed. Used to ensure accurate delivery and location identification.',
  })
  addressLine2?: string;

  @ApiProperty({
    type: String,
    description:
      'City or municipality name. Required field for a complete address. Used in shipping, billing, and geographic analysis. Should be the official city name in local language. Examples: "New York", "Ciudad de México", "São Paulo". Combined with state/province and country for full location identification.',
  })
  city: string;

  @ApiProperty({
    type: String,
    description:
      'Postal code, ZIP code, or postcode. Format varies by country (e.g., "10001" in US, "28001" in Spain, "SW1A 1AA" in UK). NULL indicates no postal code available (some countries or rural areas). Used for shipping cost calculation, delivery routing, and geographic analysis. Not strictly validated to accommodate international formats.',
  })
  postalCode?: string;

  @ApiProperty({
    type: String,
    description:
      'Foreign key reference to the country from the common bounded context. Required field specifying which country this address is located in. Used for international shipping, tax calculations, and geographic reporting. Links to common/country module for standardized country data. Constraint avoided to prevent circular dependencies across bounded contexts.',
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
      'Foreign key reference to the first-level administrative division (state, province, region) from the common bounded context. NULL indicates not specified or not applicable. Used for regional analysis, shipping zones, and tax calculations. Examples: California (US state), Ontario (Canadian province), Cataluña (Spanish autonomous community). Links to common/administrative-area-level-1 module.',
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
      'Foreign key reference to the second-level administrative division (county, district, comarca) from the common bounded context. NULL indicates not specified or not applicable. Used for detailed regional analysis and local regulations. Examples: Los Angeles County (US), Greater London (UK). Links to common/administrative-area-level-2 module.',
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
      'Foreign key reference to the third-level administrative division (municipality, township, city district) from the common bounded context. NULL indicates not specified or not applicable. Used for precise local identification and municipal-level regulations. Examples: Manhattan (NYC borough), Coyoacán (Mexico City borough). Links to common/administrative-area-level-3 module.',
    example: 'e223b857-d420-524f-b91e-04f82b9e52f1',
  })
  administrativeAreaLevel3Id?: string;

  @ApiProperty({
    type: () => CommonAdministrativeAreaLevel3Dto,
    description: 'CommonAdministrativeAreaLevel3 [input here api field description]',
  })
  administrativeAreaLevel3?: WrapperType<CommonAdministrativeAreaLevel3Dto>;

  @ApiProperty({
    type: Number,
    description:
      'Geographic latitude coordinate in decimal degrees format. Range: -90 to +90. NULL indicates coordinates not geocoded. Used for mapping, distance calculations, and location-based services. Example: 40.7128 (New York City). Precision of 7 decimal places (about 1.1 cm) for accurate positioning. Should be populated through geocoding services when possible.',
  })
  latitude?: number;

  @ApiProperty({
    type: Number,
    description:
      'Geographic longitude coordinate in decimal degrees format. Range: -180 to +180. NULL indicates coordinates not geocoded. Used for mapping, distance calculations, and route optimization. Example: -74.0060 (New York City). Precision of 7 decimal places (about 1.1 cm) for accurate positioning. Should be populated through geocoding services when possible.',
  })
  longitude?: number;

  @ApiProperty({
    type: Boolean,
    description:
      'Indicates if this is the primary address for the business partner. Primary address is used as default in documents and operations when no specific address type is requested. Only one address per partner should be primary. When true, this address is displayed first and used as fallback. Defaults to false. Required field.',
  })
  isPrimary: boolean;

  @ApiProperty({
    type: Boolean,
    description:
      'Indicates whether the address is currently valid and usable. When false, the address is no longer valid (e.g., partner moved, location closed) but preserved for historical records. Inactive addresses cannot be used in new transactions but existing references remain valid. Use instead of hard deletion to maintain audit trail. Required field, defaults to true.',
  })
  isActive: boolean;

  @ApiProperty({
    type: String,
    description:
      'Free-text field for additional address-specific notes or delivery instructions. Can include access codes, delivery time restrictions, special handling requirements, or any other relevant information. NULL indicates no notes. Examples: "Use loading dock entrance", "Call before delivery", "No deliveries on weekends". Not used for structured data or business logic.',
  })
  notes?: string;

  @ApiProperty({
    type: String,
    description:
      'Timestamp when the address record was created. Automatically set on record creation. Part of the audit trail for tracking address history and partner location changes. Used for reporting on address management patterns.',
  })
  createdAt?: string;

  @ApiProperty({
    type: String,
    description:
      'Timestamp of the last modification to this address record. Automatically updated on any field change. Used for tracking address data evolution, cache invalidation, and audit compliance. Important for monitoring data quality and identifying when addresses were last verified.',
  })
  updatedAt?: string;

  @ApiProperty({
    type: String,
    description:
      'Soft delete timestamp. NULL indicates an active address. When set, the address is hidden from normal queries but preserved for audit purposes and historical shipping/billing records. Deleted addresses cannot be used in new transactions but existing order and invoice history remains accessible. Used for compliance with data retention policies while maintaining referential integrity.',
  })
  deletedAt?: string;
}
