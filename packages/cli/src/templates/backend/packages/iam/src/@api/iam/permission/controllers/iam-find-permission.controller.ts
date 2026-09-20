/**
 * @aurora-catalyst-generated
 * @source cliter/iam/permission.aurora.yaml
 */
import { IamPermissionDto } from '@api/iam/permission/index.js';
import { IamFindPermissionHandler } from '@app/iam/permission/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[iam] permission')
@Controller('iam/permission/find')
@Auth('iam.permission.get')
export class IamFindPermissionController {
  constructor(private readonly handler: IamFindPermissionHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Find permission according to query' })
  @ApiOkResponse({
    description: 'The record has been successfully created.',
    type: IamPermissionDto,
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
