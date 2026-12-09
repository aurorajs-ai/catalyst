/**
 * @aurora-catalyst-generated
 * @source blueprint/hub/app.module.yaml
 */
import { OAuthApplicationDto } from '@api/o-auth/application/index.js';
import { WrapperType } from '@aurorajs.dev/core-back';
import { ApiProperty } from '@nestjs/swagger';

export class HubAppDto {
  @ApiProperty({
    type: String,
    description:
      'Unique identifier for the registered app. UUID v4 format, generated automatically on creation. Used as primary key for referencing this app across the HUB, in SSO token claims, and CLI provisioning workflows.',
  })
  id: string;

  @ApiProperty({
    type: Number,
    description:
      'Auto-incrementing sequential identifier for the app. Used for internal ordering, human-readable reference in admin interfaces, and optimized database queries. Not exposed in external APIs.',
  })
  rowId: number;

  @ApiProperty({
    type: String,
    description:
      'Unique machine-readable identifier for the app (e.g., "facturacion", "inventario", "crm"). Used as the public OAuth client_id (the code of the OAuthApplication provisioned in o-auth) and as the app\'s reference across the HUB. Must be lowercase, alphanumeric with hyphens only. Immutable after registration to keep the OAuth client_id stable.',
  })
  code: string;

  @ApiProperty({
    type: String,
    description:
      'Human-readable display name of the app (e.g., "Sistema de Facturacion", "Control de Inventario"). Shown in the HUB launchpad, app launcher, and navigation menus. Can be updated without affecting infrastructure.',
  })
  name: string;

  @ApiProperty({
    type: String,
    description:
      "Free-text description of the app's purpose and functionality. Displayed in the HUB app catalog to help users understand what each app does. NULL indicates no description provided.",
  })
  description?: string;

  @ApiProperty({
    type: String,
    description:
      'Full base URL of the deployed app (e.g., "https://facturacion.tudominio.com"). Used for SSO redirects, health checks, and deep linking from the HUB launchpad. Must include protocol (https). Provided at registration time.',
  })
  url: string;

  @ApiProperty({
    type: String,
    description:
      "URL to the app's logo (SVG or raster image) shown in the HUB launchpad card. Must include protocol (https). Same length convention as `url`. NULL defaults to a generic app icon in the UI.",
  })
  icon?: string;

  @ApiProperty({
    type: String,
    description:
      'Hex color code for the app card in the HUB launchpad (e.g., "#3B82F6"). Used for visual differentiation between apps in the launcher. NULL defaults to the platform\'s primary color.',
  })
  color?: string;

  @ApiProperty({
    type: Number,
    description:
      'Display order of the app in the HUB launchpad and app launcher. Lower values appear first. NULL places the app at the end. Allows administrators to prioritize frequently used apps.',
  })
  sort?: number;

  @ApiProperty({
    type: String,
    description:
      "Foreign-key reference to the OAuthApplication provisioned for this satellite app. One-to-one (avoidConstraint: no physical FK, keeping hub and o-auth decoupled at the DB level). Set during registration by the HUB create-app handler and never updated afterwards. The referenced OAuthApplication holds code = client_id and secret = client_secret used by the satellite's .env.",
    example: 'b2084ffc-d9b4-5588-a334-6a602d4cb4dc',
  })
  applicationId: string;

  @ApiProperty({
    type: () => OAuthApplicationDto,
    description:
      "Foreign-key reference to the OAuthApplication provisioned for this satellite app. One-to-one (avoidConstraint: no physical FK, keeping hub and o-auth decoupled at the DB level). Set during registration by the HUB create-app handler and never updated afterwards. The referenced OAuthApplication holds code = client_id and secret = client_secret used by the satellite's .env.",
  })
  application?: WrapperType<OAuthApplicationDto>;

  @ApiProperty({
    type: Boolean,
    description:
      'Indicates whether the app is currently active and accessible. When false, the app is hidden from the HUB launchpad, and login and token issuance of its own OAuth clients fail; reactivating it restores both. Access tokens already issued stay valid until they expire. Used to temporarily disable apps for maintenance or decommissioning without removing the registration. Defaults to true.',
  })
  isActive: boolean;

  @ApiProperty({
    type: String,
    description:
      'Timestamp when the app was registered in the HUB. Automatically set on record creation. Used for tracking when apps were added to the ecosystem.',
  })
  createdAt?: string;

  @ApiProperty({
    type: String,
    description:
      'Timestamp of the last modification to this app record. Automatically updated on any field change. Used for cache invalidation and audit trail.',
  })
  updatedAt?: string;

  @ApiProperty({
    type: String,
    description:
      'Soft delete timestamp. NULL indicates an active registration. When set, the app is hidden from the HUB but preserved for historical records and infrastructure cleanup tracking. Deprovisioning infrastructure (DNS, Plesk, database) should be handled separately before soft deletion.',
  })
  deletedAt?: string;
}
