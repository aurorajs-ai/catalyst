/**
 * @aurora-catalyst-generated
 * @source cliter/iam/user.aurora.yaml
 */
import { IamAccountFieldSchema } from '@app/iam/account/domain/index.js';
import { FieldSchema } from '@aurorajs.dev/core-back';

/**
 * Field schema for IamUser, derived from cliter/iam/user.aurora.yaml.
 * Used by @Sanitize decorator, @Format decorator and @ApplySchema decorator.
 */
export const IamUserFieldSchema: FieldSchema[] = [
  {
    name: 'id',
    type: 'id',
    nullable: false,
    maxLength: 36,
  },
  {
    name: 'accountId',
    type: 'id',
    nullable: false,
    maxLength: 36,
  },
  {
    name: 'account',
    type: 'relation',
    cardinality: 'one',
    target: () => IamAccountFieldSchema,
  },
  {
    name: 'name',
    type: 'varchar',
    nullable: false,
    maxLength: 128,
    rules: { minLength: 1 },
  },
  {
    name: 'surname',
    type: 'varchar',
    nullable: true,
    maxLength: 255,
  },
  {
    name: 'avatar',
    type: 'text',
    nullable: true,
  },
  {
    name: 'mobile',
    type: 'varchar',
    nullable: true,
    maxLength: 64,
  },
  {
    name: 'langId',
    type: 'id',
    nullable: true,
    maxLength: 36,
  },
  {
    name: 'password',
    type: 'password',
    nullable: false,
    maxLength: 255,
  },
  {
    name: 'isTwoFactorAuthenticationEnabled',
    type: 'boolean',
    nullable: false,
  },
  {
    name: 'twoFactorAuthenticationSecret',
    type: 'secret',
    nullable: true,
    maxLength: 32,
  },
  {
    name: 'rememberToken',
    type: 'secret',
    nullable: true,
    maxLength: 255,
  },
  {
    name: 'rememberTokenExpiresAt',
    type: 'dateTime',
    nullable: true,
    readOnly: true,
  },
  {
    name: 'meta',
    type: 'jsonb',
    nullable: true,
  },
  {
    name: 'failedLoginAttempts',
    type: 'int',
    nullable: false,
    readOnly: true,
  },
  {
    name: 'lockedUntil',
    type: 'dateTime',
    nullable: true,
    readOnly: true,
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
