/**
 * @aurora-catalyst-generated
 * @source blueprint/hub/app.module.yaml
 */
import { HubAppDto } from '@api/hub/app/index.js';
import { HubFindAppByIdHandler } from '@app/hub/app/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Param, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[hub] app')
@Controller('hub/app/find')
@Auth('hub.app.get')
export class HubFindAppByIdController {
  constructor(private readonly handler: HubFindAppByIdHandler) {}

  @Post(':id')
  @HttpCode(200)
  @ApiOperation({ summary: 'Find app by id' })
  @ApiOkResponse({ description: 'The record has been successfully requested.', type: HubAppDto })
  async main(
    @Param('id') id: string,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ) {
    return await this.handler.main(id, constraint, {
      timezone,
    });
  }
}
