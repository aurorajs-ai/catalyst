/**
 * @aurora-catalyst-generated
 * @source cliter/hub/app-account.aurora.yaml
 */
import { HubAppAccountDto } from '@api/hub/app-account';
import { HubDeleteAppAccountByIdHandler } from '@app/hub/app-account';
import { Auth } from '@aurora/decorators';
import { Timezone } from '@aurorajs.dev/core-back';
import { QueryStatement } from '@aurorajs.dev/core-common';
import { Body, Controller, Delete, Param } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[hub] app-account')
@Controller('hub/app-account/delete')
@Auth('hub.appAccount.delete')
export class HubDeleteAppAccountByIdController {
  constructor(private readonly handler: HubDeleteAppAccountByIdHandler) {}

  @Delete(':appId/:accountId')
  @ApiOperation({ summary: 'Delete app-account by id' })
  @ApiOkResponse({
    description: 'The record has been deleted successfully.',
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
