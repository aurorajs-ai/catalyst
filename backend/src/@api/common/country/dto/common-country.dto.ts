/**
 * @aurora-catalyst-generated
 * @source cliter/common/country.aurora.yaml
 */
import { CommonCountryMapTypeEnum } from '@api/graphql.js';
import { ApiProperty } from '@nestjs/swagger';

export class CommonCountryDto {
  @ApiProperty({
    type: String,
    description:
      'Unique identifier for the country. UUID v4 format, generated automatically on creation.',
  })
  id: string;

  @ApiProperty({
    type: Number,
    description:
      'Auto-incrementing sequential identifier for the country. Used for internal ordering, human-readable reference numbers, and optimized queries. Not exposed in external APIs. Provides a stable, predictable identifier for database operations.',
  })
  rowId: number;

  @ApiProperty({
    type: String,
    description:
      'ISO 3166-1 alpha-2 country code (two-letter code, e.g., "US", "GB", "FR"). Standard international identifier for countries. Indexed for efficient lookups.',
  })
  iso3166Alpha2: string;

  @ApiProperty({
    type: String,
    description:
      'ISO 3166-1 alpha-3 country code (three-letter code, e.g., "USA", "GBR", "FRA"). Alternative standard identifier. Indexed for efficient lookups.',
  })
  iso3166Alpha3: string;

  @ApiProperty({
    type: String,
    description:
      'ISO 3166-1 numeric country code (three-digit code, e.g., "840", "826", "250"). Numeric standard identifier. Stored as char to preserve leading zeros. Indexed for efficient lookups.',
  })
  iso3166Numeric: string;

  @ApiProperty({
    type: String,
    description:
      'Optional custom code defined by the organization for internal identification. Can be used for legacy system integration or custom business logic. Indexed for efficient lookups.',
  })
  customCode?: string;

  @ApiProperty({
    type: String,
    description:
      'International dialing prefix for phone numbers (e.g., "+1", "+44", "+33"). Used for phone number validation and formatting. Maximum 5 characters.',
  })
  prefix?: string;

  @ApiProperty({
    type: String,
    description:
      'URL or path to country flag image or icon. Used for visual representation in UI. Maximum 1022 characters for long URLs.',
  })
  image?: string;

  @ApiProperty({
    type: Number,
    description:
      'Display order for country lists. Lower values appear first. NULL values typically sorted last or alphabetically. Used for prioritizing commonly selected countries.',
  })
  sort?: number;

  @ApiProperty({
    type: Object,
    description:
      'JSON structure defining the administrative divisions hierarchy for this country. Specifies how many levels exist and their names (e.g., state/county/city). Used to configure address forms dynamically.',
  })
  administrativeAreas?: any;

  @ApiProperty({
    type: Number,
    description:
      "Geographical latitude coordinate of the country's center point. Precision of 14 decimal places allows sub-meter accuracy. Used for map visualization and initial map positioning.",
  })
  latitude?: number;

  @ApiProperty({
    type: Number,
    description:
      "Geographical longitude coordinate of the country's center point. Precision of 14 decimal places allows sub-meter accuracy. Used for map visualization and initial map positioning.",
  })
  longitude?: number;

  @ApiProperty({
    type: Number,
    description:
      'Default zoom level for map display when viewing this country. Typical range: 1 (world view) to 21 (building level). Lower values for larger countries. Determines initial map scale in UI.',
  })
  zoom?: number;

  @ApiProperty({
    enum: CommonCountryMapTypeEnum,
    description:
      'Preferred map visualization type for this country. ROADMAP: Street map view. SATELLITE: Aerial imagery. HYBRID: Satellite with road overlay. TERRAIN: Topographic relief map. NULL uses system default.',
    example: CommonCountryMapTypeEnum.TERRAIN,
  })
  mapType?: CommonCountryMapTypeEnum;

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

  @ApiProperty({
    type: String,
    description:
      'Localized name of the country in the specified language (e.g., "United States" in English, "États-Unis" in French). Indexed for efficient searching and sorting.',
  })
  name?: string;

  @ApiProperty({
    type: String,
    description:
      'Localized URL-friendly identifier derived from the translated name. Lowercase, hyphenated format. Used for SEO-friendly multilingual URLs. Indexed for routing.',
  })
  slug?: string;

  @ApiProperty({
    type: String,
    description:
      'Localized label for administrative area level 1 in this country and language (e.g., "State" in English, "État" in French, "Bundesland" in German). Used for dynamic form labels.',
  })
  administrativeAreaLevel1?: string;

  @ApiProperty({
    type: String,
    description:
      'Localized label for administrative area level 2 in this country and language (e.g., "County" in English, "Comté" in French, "Landkreis" in German). Used for dynamic form labels.',
  })
  administrativeAreaLevel2?: string;

  @ApiProperty({
    type: String,
    description:
      'Localized label for administrative area level 3 in this country and language (e.g., "City" in English, "Ville" in French, "Stadt" in German). Used for dynamic form labels.',
  })
  administrativeAreaLevel3?: string;
}
