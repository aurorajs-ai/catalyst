/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/permission-role.module.yaml
 */
import { IamPermissionDto } from '@api/iam/permission/index.js';
import { IamRoleDto } from '@api/iam/role/index.js';
import { WrapperType } from '@aurorajs.dev/core-back';
import { ApiProperty } from '@nestjs/swagger';

export class IamPermissionRoleDto {
  @ApiProperty({
    type: String,
    description: 'permissionId [input here api field description]',
    example: 'e517dd9c-29f7-5f10-beaf-ce87e0dd239a',
  })
  permissionId: string;

  @ApiProperty({
    type: () => IamPermissionDto,
    description: 'IamPermission [input here api field description]',
  })
  permission?: WrapperType<IamPermissionDto>;

  @ApiProperty({
    type: String,
    description: 'roleId [input here api field description]',
    example: '64d0ec38-5edc-50e7-b407-a7754a950c48',
  })
  roleId: string;

  @ApiProperty({
    type: () => IamRoleDto,
    description: 'IamRole [input here api field description]',
  })
  role?: WrapperType<IamRoleDto>;
}
