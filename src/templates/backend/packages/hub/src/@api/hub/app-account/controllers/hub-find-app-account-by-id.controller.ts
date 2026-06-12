/**
 * @aurora-catalyst-generated
 * @source cliter/hub/app-account.aurora.yaml
 */
import { HubAppAccountDto } from '@api/hub/app-account';
import { HubFindAppAccountByIdHandler } from '@app/hub/app-account';
import { Auth } from '@aurora/decorators';
import { Timezone } from '@aurorajs.dev/core-back';
import { QueryStatement } from '@aurorajs.dev/core-common';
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
