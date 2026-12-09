/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/tenant-account.module.yaml
 */
import { IamAccountDto } from '@api/iam/account/index.js';
import { IamTenantDto } from '@api/iam/tenant/index.js';
import { WrapperType } from '@aurorajs.dev/core-back';
import { ApiProperty } from '@nestjs/swagger';

export class IamTenantAccountDto {
  @ApiProperty({
    type: String,
    description: 'Reference to the tenant in this account-tenant association',
    example: 'b90b3391-780a-5e2b-b36b-d08548e79a7a',
  })
  tenantId: string;

  @ApiProperty({
    type: () => IamTenantDto,
    description: 'IamTenant [input here api field description]',
  })
  tenant?: WrapperType<IamTenantDto>;

  @ApiProperty({
    type: String,
    description: 'Reference to the account in this account-tenant association',
    example: '2416bff4-0667-5c51-bfa8-728f9a07454f',
  })
  accountId: string;

  @ApiProperty({
    type: () => IamAccountDto,
    description: 'IamAccount [input here api field description]',
  })
  account?: WrapperType<IamAccountDto>;
}
