/**
 * @aurora-catalyst-generated
 * @source blueprint/o-auth/refresh-token.module.yaml
 */
import { OAuthAccessTokenDto } from '@api/o-auth/access-token/index.js';
import { OAuthAuthorizationCodeDto } from '@api/o-auth/authorization-code/index.js';
import { WrapperType } from '@aurorajs.dev/core-back';
import { ApiProperty } from '@nestjs/swagger';

export class OAuthRefreshTokenDto {
  @ApiProperty({
    type: String,
    description:
      'Unique identifier for the refresh token. UUID v4 format, generated automatically on creation.',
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
      'ID of the associated access token. One-to-one relationship ensures each refresh token is tied to a specific access token instance.',
    example: 'b3e0958b-f617-5cf6-820e-c555fec6dfbf',
  })
  accessTokenId: string;

  @ApiProperty({
    type: () => OAuthAccessTokenDto,
    description:
      'ID of the associated access token. One-to-one relationship ensures each refresh token is tied to a specific access token instance.',
  })
  accessToken?: WrapperType<OAuthAccessTokenDto>;

  @ApiProperty({
    type: String,
    description:
      'Lowercase hex SHA-256 digest of the refresh token value; the value itself is never stored. A digest of a 384-bit random value needs no salt or slow hash and allows an exact indexed lookup when the client presents the token. It is not a credential, so it is not declared secret and the repository can query it without a masked-property exemption.',
  })
  tokenHash: string;

  @ApiProperty({
    type: String,
    description:
      'Authorization code whose exchange started the rotation chain. Every refresh token of a login descends from exactly one code exchange, so the code is the group key: rotation inherits it, and reuse of either the code or an already-revoked refresh token revokes every refresh token that carries it, ending a stolen chain without touching other logins of the account. A real foreign key: a code that still has refresh tokens cannot be deleted.',
    example: '98c52ca6-4447-5ac5-ab05-2ba73c1db033',
  })
  authorizationCodeId: string;

  @ApiProperty({
    type: () => OAuthAuthorizationCodeDto,
    description: 'OAuthAuthorizationCode [input here api field description]',
  })
  authorizationCode?: WrapperType<OAuthAuthorizationCodeDto>;

  @ApiProperty({
    type: Boolean,
    description:
      'Indicates whether the refresh token has been revoked. Revoked tokens cannot be used to obtain new access tokens. Set atomically on rotation (`WHERE is_revoked = false`), and on logout, reuse of the authorization code or of a revoked refresh token, account deactivation or password change. Presenting a revoked token is treated as reuse.',
    example: true,
  })
  isRevoked: boolean;

  @ApiProperty({
    type: String,
    description:
      'Expiration timestamp for the refresh token. After this time, the token cannot be used to obtain new access tokens. NULL means no expiration (not recommended for security).',
  })
  expiresAt?: string;

  @ApiProperty({
    type: String,
    description: 'Timestamp when the refresh token was created. Automatically set on creation.',
  })
  createdAt?: string;

  @ApiProperty({
    type: String,
    description:
      'Timestamp when the refresh token was last updated. Automatically updated on modification.',
  })
  updatedAt?: string;
}
