/**
 * @aurora-catalyst-generated
 * @source cliter/hub/app.aurora.yaml
 */
import { HubAppDto, HubUpdateAppByIdDto } from '@api/hub/app';
import { HubUpdateAppByIdHandler } from '@app/hub/app';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { QueryStatement } from '@aurorajs.dev/core-common';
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
