/**
 * @aurora-catalyst-generated
 * @source blueprint/hub/app-account.module.yaml
 */
import { HubAppAccountDto } from '@api/hub/app-account/index.js';
import { HubFindAppAccountByIdHandler } from '@app/hub/app-account/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Param, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[hub] app-account')
@Controller('hub/app-account/find')
@Auth('hub.appAccount.get')
export class HubFindAppAccountByIdController {
  constructor(private readonly handler: HubFindAppAccountByIdHandler) {}

  @Post(':appId/:accountId')
  @HttpCode(200)
  @ApiOperation({ summary: 'Find app-account by id' })
  @ApiOkResponse({
    description: 'The record has been successfully requested.',
    type: HubAppAccountDto,
  })
  async main(
    @Param('appId') appId: string,
    @Param('accountId') accountId: string,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ) {
    return await this.handler.main(appId, accountId, constraint, {
      timezone,
    });
  }
}
