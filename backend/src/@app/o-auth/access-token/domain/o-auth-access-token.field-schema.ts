/**
 * @aurora-catalyst-generated
 * @source cliter/o-auth/access-token.aurora.yaml
 */
import { OAuthClientFieldSchema } from '@app/o-auth/client/domain/index.js';
import { OAuthRefreshTokenFieldSchema } from '@app/o-auth/refresh-token/domain/index.js';
import { FieldSchema } from '@aurorajs.dev/core-back';

/**
 * Field schema for OAuthAccessToken, derived from cliter/o-auth/access-token.aurora.yaml.
 * Used by @Sanitize decorator, @Format decorator and @ApplySchema decorator.
 */
export const OAuthAccessTokenFieldSchema: FieldSchema[] = [
  {
    name: 'id',
    type: 'id',
    nullable: false,
    maxLength: 36,
  },
  {
    name: 'clientId',
    type: 'id',
    nullable: false,
    maxLength: 36,
  },
  {
    name: 'client',
    type: 'relation',
    cardinality: 'one',
    target: () => OAuthClientFieldSchema,
  },
  {
    name: 'accountId',
    type: 'id',
    nullable: true,
    maxLength: 36,
  },
  {
    name: 'token',
    type: 'secret',
    nullable: false,
    maxLength: 2048,
    rules: { minLength: 1 },
  },
  {
    name: 'name',
    type: 'varchar',
    nullable: true,
    maxLength: 128,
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
    name: 'refreshToken',
    type: 'relation',
    cardinality: 'one',
    target: () => OAuthRefreshTokenFieldSchema,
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
  {
    name: 'deletedAt',
    type: 'dateTime',
    nullable: true,
  },
];
