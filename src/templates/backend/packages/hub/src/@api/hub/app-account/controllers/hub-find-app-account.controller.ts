/**
 * @aurora-catalyst-generated
 * @source cliter/hub/app-account.aurora.yaml
 */
import { HubAppAccountDto } from '@api/hub/app-account';
import { HubFindAppAccountHandler } from '@app/hub/app-account';
import { Auth } from '@aurora/decorators';
import { Timezone } from '@aurorajs.dev/core-back';
import { QueryStatement } from '@aurorajs.dev/core-common';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[hub] app-account')
@Controller('hub/app-account/find')
@Auth('hub.appAccount.get')
export class HubFindAppAccountController {
  constructor(private readonly handler: HubFindAppAccountHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Find app-account according to query' })
  @ApiOkResponse({
    description: 'The record has been successfully created.',
    type: HubAppAccountDto,
  })
  @ApiBody({ type: QueryStatement })
  @ApiQuery({ name: 'query', type: QueryStatement })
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
