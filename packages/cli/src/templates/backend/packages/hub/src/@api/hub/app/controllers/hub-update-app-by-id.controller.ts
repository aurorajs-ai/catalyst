/**
 * @aurora-catalyst-generated
 * @source blueprint/hub/app.module.yaml
 */
import { HubAppDto, HubUpdateAppByIdDto } from '@api/hub/app/index.js';
import { HubUpdateAppByIdHandler } from '@app/hub/app/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[hub] app')
@Controller('hub/app/update')
@Auth('hub.app.update')
export class HubUpdateAppByIdController {
  constructor(private readonly handler: HubUpdateAppByIdHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update app by id' })
  @ApiOkResponse({ description: 'The record has been successfully updated.', type: HubAppDto })
  async main(
    @Body() payload: HubUpdateAppByIdDto,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
