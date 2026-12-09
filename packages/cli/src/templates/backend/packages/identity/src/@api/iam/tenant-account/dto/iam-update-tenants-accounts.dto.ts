/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/tenant-account.module.yaml
 */
import { ApiProperty } from '@nestjs/swagger';

export class IamUpdateTenantsAccountsDto {
  @ApiProperty({
    type: String,
    description: 'Reference to the tenant in this account-tenant association',
    example: 'b90b3391-780a-5e2b-b36b-d08548e79a7a',
  })
  tenantId?: string;

  @ApiProperty({
    type: String,
    description: 'Reference to the account in this account-tenant association',
    example: '2416bff4-0667-5c51-bfa8-728f9a07454f',
  })
  accountId?: string;
}
