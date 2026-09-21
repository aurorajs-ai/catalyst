/**
 * @aurora-catalyst-generated
 * @source cliter/common/administrative-area-level-3.aurora.yaml
 */
import { CommonAdministrativeAreaLevel1Dto } from '@api/common/administrative-area-level-1/index.js';
import { CommonAdministrativeAreaLevel2Dto } from '@api/common/administrative-area-level-2/index.js';
import { CommonCountryDto } from '@api/common/country/index.js';
import { CommonAdministrativeAreaLevel3MapTypeEnum } from '@api/graphql.js';
import { WrapperType } from '@aurorajs.dev/core-back';
import { ApiProperty } from '@nestjs/swagger';

export class CommonAdministrativeAreaLevel3Dto {
  @ApiProperty({
    type: String,
    description:
      'Unique identifier for the administrative area level 3. UUID v4 format, generated automatically on creation.',
  })
  id: string;

  @ApiProperty({
    type: Number,
    description:
      'Auto-incrementing sequential identifier for the administrative area level 3. Used for internal ordering, human-readable reference numbers, and optimized queries. Not exposed in external APIs. Provides a stable, predictable identifier for database operations.',
  })
  rowId: number;

  @ApiProperty({
    type: String,
    description:
      'Foreign key to the country this administrative area belongs to. Denormalized from level 1 for efficient querying without joins.',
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
      'Foreign key to the administrative area level 1. Denormalized from level 2 for efficient querying without joins. Establishes top-level hierarchy.',
    example: '7be2de38-b26b-5549-ba9e-8d04d32b1e03',
  })
  administrativeAreaLevel1Id: string;

  @ApiProperty({
    type: () => CommonAdministrativeAreaLevel1Dto,
    description: 'CommonAdministrativeAreaLevel1 [input here api field description]',
  })
  administrativeAreaLevel1?: WrapperType<CommonAdministrativeAreaLevel1Dto>;

  @ApiProperty({
    type: String,
    description:
      'Foreign key to the parent administrative area level 2. Establishes direct hierarchical relationship (e.g., city belongs to county).',
    example: '58a6f3b7-7a2f-56e4-82bf-e482a0bd2547',
  })
  administrativeAreaLevel2Id: string;

  @ApiProperty({
    type: () => CommonAdministrativeAreaLevel2Dto,
    description: 'CommonAdministrativeAreaLevel2 [input here api field description]',
  })
  administrativeAreaLevel2?: WrapperType<CommonAdministrativeAreaLevel2Dto>;

  @ApiProperty({
    type: String,
    description:
      'Standard code for the administrative area (e.g., "LA" for Los Angeles city). Must be unique across all level 3 areas. Maximum 8 characters.',
  })
  code: string;

  @ApiProperty({
    type: String,
    description:
      'Optional custom code defined by the organization for internal identification. Must be unique if provided. Can be used for legacy system integration or custom business logic.',
  })
  customCode?: string;

  @ApiProperty({
    type: String,
    description:
      'Full name of the administrative area (e.g., "Los Angeles", "Manhattan", "Paris"). Indexed for efficient searching and sorting.',
  })
  name: string;

  @ApiProperty({
    type: String,
    description:
      'URL-friendly identifier derived from the name. Lowercase, hyphenated format (e.g., "los-angeles", "new-york-city"). Used for SEO-friendly URLs and routing.',
  })
  slug: string;

  @ApiProperty({
    type: Number,
    description:
      "Geographical latitude coordinate of the administrative area's center point. Precision of 14 decimal places allows sub-meter accuracy. Used for map visualization and distance calculations.",
  })
  latitude?: number;

  @ApiProperty({
    type: Number,
    description:
      "Geographical longitude coordinate of the administrative area's center point. Precision of 14 decimal places allows sub-meter accuracy. Used for map visualization and distance calculations.",
  })
  longitude?: number;

  @ApiProperty({
    type: Number,
    description:
      'Default zoom level for map display when viewing this administrative area. Typical range: 1 (world view) to 21 (building level). Usually highest zoom level for detailed city/municipality view.',
  })
  zoom?: number;

  @ApiProperty({
    enum: CommonAdministrativeAreaLevel3MapTypeEnum,
    description:
      'Preferred map visualization type for this area. ROADMAP: Street map view. SATELLITE: Aerial imagery. HYBRID: Satellite with road overlay. TERRAIN: Topographic relief map. NULL uses system default.',
    example: CommonAdministrativeAreaLevel3MapTypeEnum.TERRAIN,
  })
  mapType?: CommonAdministrativeAreaLevel3MapTypeEnum;

  @ApiProperty({
    type: String,
    description:
      'Timestamp when the record was created. Automatically set on insertion. Part of audit trail.',
  })
  createdAt?: string;

  @ApiProperty({
    type: String,
    description:
      'Timestamp of the last update to the record. Automatically updated on modification. Part of audit trail.',
  })
  updatedAt?: string;

  @ApiProperty({
    type: String,
    description:
      'Soft delete timestamp. NULL indicates active record. When set, record is excluded from normal queries but preserved for audit and recovery.',
  })
  deletedAt?: string;
}
