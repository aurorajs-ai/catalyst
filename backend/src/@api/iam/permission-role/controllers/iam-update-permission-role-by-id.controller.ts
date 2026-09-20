/**
 * @aurora-catalyst-generated
 * @source cliter/iam/permission-role.aurora.yaml
 */
import {
  IamPermissionRoleDto,
  IamUpdatePermissionRoleByIdDto,
} from '@api/iam/permission-role/index.js';
import { IamUpdatePermissionRoleByIdHandler } from '@app/iam/permission-role/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[iam] permission-role')
@Controller('iam/permission-role/update')
@Auth('iam.permissionRole.update')
export class IamUpdatePermissionRoleByIdController {
  constructor(private readonly handler: IamUpdatePermissionRoleByIdHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update permission-role by id' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: IamPermissionRoleDto,
  })
  async main(
    @Body() payload: IamUpdatePermissionRoleByIdDto,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
