/**
 * @aurora-catalyst-generated
 * @source blueprint/o-auth/refresh-token.module.yaml
 */
import { OAuthAccessTokenFieldSchema } from '@app/o-auth/access-token/domain/index.js';
import { OAuthAuthorizationCodeFieldSchema } from '@app/o-auth/authorization-code/domain/index.js';
import { FieldSchema } from '@aurorajs.dev/core-back';

/**
 * Field schema for OAuthRefreshToken, derived from blueprint/o-auth/refresh-token.module.yaml.
 * Used by @Sanitize decorator, @Format decorator and @ApplySchema decorator.
 */
export const OAuthRefreshTokenFieldSchema: FieldSchema[] = [
  {
    name: 'id',
    type: 'id',
    nullable: false,
    maxLength: 36,
  },
  {
    name: 'accessTokenId',
    type: 'id',
    nullable: false,
    maxLength: 36,
  },
  {
    name: 'accessToken',
    type: 'relation',
    cardinality: 'one',
    target: () => OAuthAccessTokenFieldSchema,
  },
  {
    name: 'tokenHash',
    type: 'char',
    nullable: false,
    maxLength: 64,
    rules: { minLength: 1 },
  },
  {
    name: 'authorizationCodeId',
    type: 'id',
    nullable: false,
    maxLength: 36,
  },
  {
    name: 'authorizationCode',
    type: 'relation',
    cardinality: 'one',
    target: () => OAuthAuthorizationCodeFieldSchema,
  },
  {
    name: 'isRevoked',
    type: 'boolean',
    nullable: false,
  },
  {
    name: 'expiresAt',
    type: 'dateTime',
    nullable: true,
  },
  {
    name: 'createdAt',
    type: 'dateTime',
    nullable: true,
  },
  {
    name: 'updatedAt',
    type: 'dateTime',
    nullable: true,
  },
];
