/**
 * @aurora-catalyst-generated
 * @source cliter/iam/tenant-account.aurora.yaml
 */
import { IamTenantAccountDto } from '@api/iam/tenant-account/index.js';
import { IamFindTenantAccountHandler } from '@app/iam/tenant-account/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[iam] tenant-account')
@Controller('iam/tenant-account/find')
@Auth('iam.tenantAccount.get')
export class IamFindTenantAccountController {
  constructor(private readonly handler: IamFindTenantAccountHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Find tenant-account according to query' })
  @ApiOkResponse({
    description: 'The record has been successfully created.',
    type: IamTenantAccountDto,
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
