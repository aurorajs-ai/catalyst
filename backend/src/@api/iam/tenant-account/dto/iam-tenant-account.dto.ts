/**
 * @aurora-catalyst-generated
 * @source cliter/iam/tenant-account.aurora.yaml
 */
import { IamAccountDto } from '@api/iam/account';
import { IamTenantDto } from '@api/iam/tenant';
import { ApiProperty } from '@nestjs/swagger';

export class IamTenantAccountDto {
  @ApiProperty({
    type: String,
    description:
      'Reference to the tenant in this tenant-account association. Part of composite primary key ensuring unique account-tenant pairs.',
    example: 'b90b3391-780a-5e2b-b36b-d08548e79a7a',
  })
  tenantId: string;

  @ApiProperty({
    type: () => IamTenantDto,
    description: 'IamTenant [input here api field description]',
  })
  tenant?: IamTenantDto;

  @ApiProperty({
    type: String,
    description:
      'Reference to the account in this tenant-account association. Part of composite primary key ensuring unique account-tenant pairs.',
    example: '2416bff4-0667-5c51-bfa8-728f9a07454f',
  })
  accountId: string;

  @ApiProperty({
    type: () => IamAccountDto,
    description: 'IamAccount [input here api field description]',
  })
  account?: IamAccountDto;
}
