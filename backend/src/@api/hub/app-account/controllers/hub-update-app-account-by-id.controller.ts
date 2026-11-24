/**
 * @aurora-catalyst-generated
 * @source blueprint/hub/app-account.module.yaml
 */
import { HubAppAccountDto, HubUpdateAppAccountByIdDto } from '@api/hub/app-account/index.js';
import { HubUpdateAppAccountByIdHandler } from '@app/hub/app-account/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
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
