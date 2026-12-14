/**
 * @aurora-catalyst-generated
 * @source blueprint/o-auth/access-token.module.yaml
 */
import { OAuthClientDto } from '@api/o-auth/client/index.js';
import { OAuthRefreshTokenDto } from '@api/o-auth/refresh-token/index.js';
import { WrapperType } from '@aurorajs.dev/core-back';
import { ApiProperty } from '@nestjs/swagger';

export class OAuthAccessTokenDto {
  @ApiProperty({
    type: String,
    description:
      'Unique identifier for the access token. UUID v4 format, generated before signing and carried by the JWT as its `jti` claim, so the row can be loaded by primary key on every request.',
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
      'ID of the OAuth client that owns this access token. Links the token to the application and grant type used for authorization.',
    example: '589cf4d0-af83-5c3a-8683-3c162633d000',
  })
  clientId: string;

  @ApiProperty({
    type: () => OAuthClientDto,
    description: 'OAuthClient [input here api field description]',
  })
  client?: WrapperType<OAuthClientDto>;

  @ApiProperty({
    type: String,
    description:
      'ID of the account the token acts as: the SERVICE account for client credentials. The bearer guard rejects a row whose accountId differs from the JWT sub. Used to link tokens to account identity.',
  })
  accountId?: string;

  @ApiProperty({
    type: String,
    description:
      "Audience (aud) the JWT was signed for, recorded so a refresh can issue the next token for the same audience: the MCP resource URL for a token issued for that resource. NULL when the token's audience is its client_id.",
  })
  audience?: string;

  @ApiProperty({
    type: Boolean,
    description:
      'Indicates whether the access token has been revoked. The bearer guard reads this flag on every request, so a revoked token is rejected immediately. Set to true on logout, refresh rotation, refresh-token reuse detection, account deactivation or password change.',
  })
  isRevoked: boolean;

  @ApiProperty({
    type: String,
    description:
      'Expiration timestamp for the access token. After this time, the token is invalid for API requests. Typically set to minutes or hours from creation for security.',
  })
  expiresAt?: string;

  @ApiProperty({
    type: () => OAuthRefreshTokenDto,
    description:
      'One-to-one relationship with a refresh token. When present, the refresh token can be used to obtain a new access token after this one expires.',
  })
  refreshToken?: WrapperType<OAuthRefreshTokenDto>;

  @ApiProperty({
    type: String,
    description: 'Timestamp when the access token was created. Automatically set on creation.',
  })
  createdAt?: string;

  @ApiProperty({
    type: String,
    description:
      'Timestamp when the access token was last updated. Automatically updated on modification.',
  })
  updatedAt?: string;
}
