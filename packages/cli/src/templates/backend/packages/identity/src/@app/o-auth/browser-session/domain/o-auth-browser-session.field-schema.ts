/**
 * @aurora-catalyst-generated
 * @source blueprint/o-auth/browser-session.module.yaml
 */
import { FieldSchema } from '@aurorajs.dev/core-back';

/**
 * Field schema for OAuthBrowserSession, derived from blueprint/o-auth/browser-session.module.yaml.
 * Used by @Sanitize decorator, @Format decorator and @ApplySchema decorator.
 */
export const OAuthBrowserSessionFieldSchema: FieldSchema[] = [
  {
    name: 'id',
    type: 'id',
    nullable: false,
    maxLength: 36,
  },
  {
    name: 'tokenHash',
    type: 'char',
    nullable: false,
    maxLength: 64,
    rules: { minLength: 1 },
  },
  {
    name: 'accountId',
    type: 'id',
    nullable: false,
    maxLength: 36,
  },
  {
    name: 'accessToken',
    type: 'encrypted',
    nullable: false,
    rules: { minLength: 1 },
  },
  {
    name: 'refreshToken',
    type: 'encrypted',
    nullable: false,
    rules: { minLength: 1 },
  },
  {
    name: 'accessTokenExpiresAt',
    type: 'dateTime',
    nullable: false,
  },
  {
    name: 'impersonatedAccountId',
    type: 'id',
    nullable: true,
    maxLength: 36,
  },
  {
    name: 'impersonationAccessToken',
    type: 'encrypted',
    nullable: true,
  },
  {
    name: 'impersonationExpiresAt',
    type: 'dateTime',
    nullable: true,
  },
  {
    name: 'identityKey',
    type: 'varchar',
    nullable: false,
    maxLength: 64,
    rules: { minLength: 1 },
  },
  {
    name: 'renewalLeaseExpiresAt',
    type: 'dateTime',
    nullable: true,
  },
  {
    name: 'isRevoked',
    type: 'boolean',
    nullable: false,
  },
  {
    name: 'expiresAt',
    type: 'dateTime',
    nullable: false,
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
