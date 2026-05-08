/**
 * @aurora-catalyst-generated
 * @source cliter/iam/role-account.aurora.yaml
 */
import { ApiProperty } from '@nestjs/swagger';

export class IamUpdateRolesAccountsDto {
  @ApiProperty({
    type: String,
    description: 'roleId [input here api field description]',
    example: '64d0ec38-5edc-50e7-b407-a7754a950c48',
  })
  roleId?: string;

  @ApiProperty({
    type: String,
    description: 'accountId [input here api field description]',
    example: '2416bff4-0667-5c51-bfa8-728f9a07454f',
  })
  accountId?: string;
}
