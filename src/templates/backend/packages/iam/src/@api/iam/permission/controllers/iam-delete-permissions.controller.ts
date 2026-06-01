/**
 * @aurora-catalyst-generated
 * @source cliter/iam/permission.aurora.yaml
 */
import { IamPermissionDto } from '@api/iam/permission';
import { IamDeletePermissionsHandler } from '@app/iam/permission';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { QueryStatement } from '@aurorajs.dev/core-common';
import { Body, Controller, Delete } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[iam] permission')
@Controller('iam/permissions/delete')
@Auth('iam.permission.delete')
export class IamDeletePermissionsController {
  constructor(private readonly handler: IamDeletePermissionsHandler) {}

  @Delete()
  @ApiOperation({ summary: 'Delete permissions in batch according to query' })
  @ApiOkResponse({
    description: 'The records has been deleted successfully.',
    type: [IamPermissionDto],
  })
  @ApiBody({ type: QueryStatement })
  @ApiQuery({ name: 'query', type: QueryStatement })
  async main(
    @Body('query') queryStatement?: QueryStatement,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
