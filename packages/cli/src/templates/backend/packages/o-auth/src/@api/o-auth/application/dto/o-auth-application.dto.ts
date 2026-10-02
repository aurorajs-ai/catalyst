/**
 * @aurora-catalyst-generated
 * @source cliter/o-auth/application.aurora.yaml
 */
import { OAuthApplicationTokenEndpointAuthMethodEnum } from '@api/graphql.js';
import { OAuthClientDto } from '@api/o-auth/client/index.js';
import { WrapperType } from '@aurorajs.dev/core-back';
import { ApiProperty } from '@nestjs/swagger';

export class OAuthApplicationDto {
  @ApiProperty({
    type: String,
    description:
      'Unique identifier for the application. UUID v4 format, generated automatically on creation.',
  })
  id: string;

  @ApiProperty({
    type: Number,
    description:
      'Auto-incrementing row identifier. Used for internal ordering and as a numeric alternative to UUID.',
  })
  rowId: number;

  @ApiProperty({
    type: String,
    description:
      'Unique code identifier for the application. Used as the client_id in OAuth flows. Convention: Lowercase, hyphen-separated (e.g., my-app, mobile-client).',
  })
  code: string;

  @ApiProperty({
    type: String,
    description:
      'Human-readable name for the application. Displayed in authorization prompts and admin interfaces.',
  })
  name: string;

  @ApiProperty({
    enum: OAuthApplicationTokenEndpointAuthMethodEnum,
    description:
      'How the application authenticates at the token and revocation endpoints (RFC 7591 token_endpoint_auth_method). NONE: public client, identified only by its client_id in the form body, no secret (authorization code + PKCE, e.g. the SPA). CLIENT_SECRET_BASIC: confidential client, presents its secret with HTTP Basic authentication.',
  })
  tokenEndpointAuthMethod: OAuthApplicationTokenEndpointAuthMethodEnum;

  @ApiProperty({
    type: String,
    description:
      'Application secret used for authentication by a CLIENT_SECRET_BASIC application; absent (null) for a NONE application. Stored as a bcrypt hash — never returned in plain text on any read path. Written through the password type handler (via @ApplySchema) which bcrypt-hashes the presented plaintext before storage. Verified at authentication time with bcrypt.compare(presentedPlaintext, storedHash). Setting or updating this field requires passing the new PLAINTEXT value (minimum 8 characters, enforced by the password type handler); the handler hashes it automatically.',
  })
  secret?: string;

  @ApiProperty({
    type: Boolean,
    description:
      'Indicates whether this is a master application with elevated privileges. Master applications typically have access to all scopes and bypass certain restrictions.',
  })
  isMaster: boolean;

  @ApiProperty({
    type: () => [OAuthClientDto],
    description:
      'Many-to-many relationship with OAuth clients. An application can have multiple clients representing different grant types or deployment environments.',
  })
  clients?: WrapperType<OAuthClientDto>[];

  @ApiProperty({
    type: String,
    description: 'Timestamp when the application was created. Automatically set on creation.',
  })
  createdAt?: string;

  @ApiProperty({
    type: String,
    description:
      'Timestamp when the application was last updated. Automatically updated on modification.',
  })
  updatedAt?: string;

  @ApiProperty({
    type: String,
    description:
      'Soft delete timestamp. NULL means active application. When set, application is excluded from normal queries but preserved for audit trail.',
  })
  deletedAt?: string;
}
