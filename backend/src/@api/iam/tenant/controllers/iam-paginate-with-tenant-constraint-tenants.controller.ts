/**
 * @aurora-catalyst-generated
 * @source cliter/iam/tenant.aurora.yaml
 */
import { IamTenantDto } from '@api/iam/tenant';
import { IamPaginateWithTenantConstraintTenantsHandler } from '@app/iam/tenant';
import { Auth } from '@aurora/decorators';
import { Timezone } from '@aurorajs.dev/core-back';
import { QueryStatement } from '@aurorajs.dev/core-common';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[iam] tenant')
@Controller('iam/tenants/paginate-with-tenant-constraint')
@Auth('iam.tenant.get')
export class IamPaginateWithTenantConstraintTenantsController {
  constructor(private readonly handler: IamPaginateWithTenantConstraintTenantsHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'paginate-with-tenant-constraint tenant' })
  @ApiOkResponse({
    description: 'The operation has been successfully executed.',
    type: IamTenantDto,
  })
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
