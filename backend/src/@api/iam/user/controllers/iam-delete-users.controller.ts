/**
 * @aurora-catalyst-generated
 * @source cliter/iam/user.aurora.yaml
 */
import { IamUserDto } from '@api/iam/user/index.js';
import { IamDeleteUsersHandler } from '@app/iam/user/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Delete } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[iam] user')
@Controller('iam/users/delete')
@Auth('iam.user.delete')
export class IamDeleteUsersController {
  constructor(private readonly handler: IamDeleteUsersHandler) {}

  @Delete()
  @ApiOperation({ summary: 'Delete users in batch according to query' })
  @ApiOkResponse({ description: 'The records has been deleted successfully.', type: [IamUserDto] })
  @ApiBody({ type: Object })
  @ApiQuery({ name: 'query', type: Object })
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
