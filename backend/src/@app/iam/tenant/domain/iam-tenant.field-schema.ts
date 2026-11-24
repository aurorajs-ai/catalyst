/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/tenant.module.yaml
 */
import { IamAccountFieldSchema } from '@app/iam/account/domain/index.js';
import { FieldSchema } from '@aurorajs.dev/core-back';

/**
 * Field schema for IamTenant, derived from blueprint/iam/tenant.module.yaml.
 * Used by @Sanitize decorator, @Format decorator and @ApplySchema decorator.
 */
export const IamTenantFieldSchema: FieldSchema[] = [
  {
    name: 'id',
    type: 'id',
    nullable: false,
    maxLength: 36,
  },
  {
    name: 'parentId',
    type: 'id',
    nullable: true,
    maxLength: 36,
  },
  {
    name: 'parent',
    type: 'relation',
    cardinality: 'one',
    target: () => IamTenantFieldSchema,
  },
  {
    name: 'name',
    type: 'varchar',
    nullable: false,
    maxLength: 128,
    rules: { minLength: 1 },
  },
  {
    name: 'code',
    type: 'varchar',
    nullable: true,
    maxLength: 64,
  },
  {
    name: 'logo',
    type: 'jsonb',
    nullable: true,
  },
  {
    name: 'isActive',
    type: 'boolean',
    nullable: false,
  },
  {
    name: 'meta',
    type: 'jsonb',
    nullable: true,
  },
  {
    name: 'accounts',
    type: 'relation',
    cardinality: 'many',
    target: () => IamAccountFieldSchema,
  },
  {
    name: 'managedBy',
    type: 'varchar',
    nullable: true,
    maxLength: 64,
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
