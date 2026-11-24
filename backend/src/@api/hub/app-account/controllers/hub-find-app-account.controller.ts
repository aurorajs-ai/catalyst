/**
 * @aurora-catalyst-generated
 * @source blueprint/hub/app-account.module.yaml
 */
import { HubAppAccountDto } from '@api/hub/app-account/index.js';
import { HubFindAppAccountHandler } from '@app/hub/app-account/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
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
