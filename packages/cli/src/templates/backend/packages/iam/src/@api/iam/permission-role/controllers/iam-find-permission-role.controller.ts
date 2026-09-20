/**
 * @aurora-catalyst-generated
 * @source cliter/iam/permission-role.aurora.yaml
 */
import { IamPermissionRoleDto } from '@api/iam/permission-role/index.js';
import { IamFindPermissionRoleHandler } from '@app/iam/permission-role/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[iam] permission-role')
@Controller('iam/permission-role/find')
@Auth('iam.permissionRole.get')
export class IamFindPermissionRoleController {
  constructor(private readonly handler: IamFindPermissionRoleHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Find permission-role according to query' })
  @ApiOkResponse({
    description: 'The record has been successfully created.',
    type: IamPermissionRoleDto,
  })
  @ApiBody({ type: Object })
  @ApiQuery({ name: 'query', type: Object })
  async main(
    @Body('query') queryStatement?: QueryStatement,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ) {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
