/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/tenant-account.module.yaml
 */
import { IamAccountFieldSchema } from '@app/iam/account/domain/index.js';
import { IamTenantFieldSchema } from '@app/iam/tenant/domain/index.js';
import { FieldSchema } from '@aurorajs.dev/core-back';

/**
 * Field schema for IamTenantAccount, derived from blueprint/iam/tenant-account.module.yaml.
 * Used by @Sanitize decorator, @Format decorator and @ApplySchema decorator.
 */
export const IamTenantAccountFieldSchema: FieldSchema[] = [
  {
    name: 'tenantId',
    type: 'id',
    nullable: false,
    maxLength: 36,
  },
  {
    name: 'tenant',
    type: 'relation',
    cardinality: 'one',
    target: () => IamTenantFieldSchema,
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
];
