/**
 * @aurora-catalyst-generated
 * @source cliter/iam/tenant-account.aurora.yaml
 */
import { FieldSchema } from '@aurorajs.dev/core-back';

/**
 * Field schema for IamTenantAccount, derived from cliter/iam/tenant-account.aurora.yaml.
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
    name: 'accountId',
    type: 'id',
    nullable: false,
    maxLength: 36,
  },
];
