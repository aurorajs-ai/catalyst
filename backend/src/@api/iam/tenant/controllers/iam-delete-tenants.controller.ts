/**
 * @aurora-catalyst-generated
 * @source cliter/iam/tenant.aurora.yaml
 */
import { IamTenantDto } from '@api/iam/tenant/index.js';
import { IamDeleteTenantsHandler } from '@app/iam/tenant/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Delete } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[iam] tenant')
@Controller('iam/tenants/delete')
@Auth('iam.tenant.delete')
export class IamDeleteTenantsController {
  constructor(private readonly handler: IamDeleteTenantsHandler) {}

  @Delete()
  @ApiOperation({ summary: 'Delete tenants in batch according to query' })
  @ApiOkResponse({
    description: 'The records has been deleted successfully.',
    type: [IamTenantDto],
  })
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
