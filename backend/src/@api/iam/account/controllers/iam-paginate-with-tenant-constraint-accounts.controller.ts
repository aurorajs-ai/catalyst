/**
 * @aurora-catalyst-generated
 * @source cliter/iam/account.aurora.yaml
 */
import { IamAccountDto } from '@api/iam/account/index.js';
import { IamPaginateWithTenantConstraintAccountsHandler } from '@app/iam/account/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[iam] account')
@Controller('iam/accounts/paginate-with-tenant-constraint')
@Auth('iam.account.get')
export class IamPaginateWithTenantConstraintAccountsController {
  constructor(private readonly handler: IamPaginateWithTenantConstraintAccountsHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'paginate-with-tenant-constraint account' })
  @ApiOkResponse({
    description: 'The operation has been successfully executed.',
    type: IamAccountDto,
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
