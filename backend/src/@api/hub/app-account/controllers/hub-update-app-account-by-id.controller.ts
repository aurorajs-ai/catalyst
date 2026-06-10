/**
 * @aurora-catalyst-generated
 * @source cliter/hub/app-account.aurora.yaml
 */
import { HubAppAccountDto, HubUpdateAppAccountByIdDto } from '@api/hub/app-account';
import { HubUpdateAppAccountByIdHandler } from '@app/hub/app-account';
import { Auth } from '@aurora/decorators';
import { Timezone } from '@aurorajs.dev/core-back';
import { QueryStatement } from '@aurorajs.dev/core-common';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[hub] app-account')
@Controller('hub/app-account/update')
@Auth('hub.appAccount.update')
export class HubUpdateAppAccountByIdController {
  constructor(private readonly handler: HubUpdateAppAccountByIdHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update app-account by id' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: HubAppAccountDto,
  })
  async main(
    @Body() payload: HubUpdateAppAccountByIdDto,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ) {
    return await this.handler.main(payload, constraint, {
      timezone,
    });
  }
}
