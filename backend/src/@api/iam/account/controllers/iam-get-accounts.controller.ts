/**
 * @aurora-catalyst-generated
 * @source cliter/iam/account.aurora.yaml
 */
import { IamAccountDto } from '@api/iam/account/index.js';
import { IamGetAccountsHandler } from '@app/iam/account/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[iam] account')
@Controller('iam/accounts/get')
@Auth('iam.account.get')
export class IamGetAccountsController {
  constructor(private readonly handler: IamGetAccountsHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Get accounts according to query' })
  @ApiOkResponse({ description: 'The records has been found successfully.', type: [IamAccountDto] })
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
