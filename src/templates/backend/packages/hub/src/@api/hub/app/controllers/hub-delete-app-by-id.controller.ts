/**
 * @aurora-catalyst-generated
 * @source cliter/hub/app.aurora.yaml
 */
import { HubAppDto } from '@api/hub/app';
import { HubDeleteAppByIdHandler } from '@app/hub/app';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { QueryStatement } from '@aurorajs.dev/core-common';
import { Body, Controller, Delete, Param } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[hub] app')
@Controller('hub/app/delete')
@Auth('hub.app.delete')
export class HubDeleteAppByIdController {
  constructor(private readonly handler: HubDeleteAppByIdHandler) {}

  @Delete(':id')
  @ApiOperation({ summary: 'Delete app by id' })
  @ApiOkResponse({ description: 'The record has been deleted successfully.', type: HubAppDto })
  async main(
    @Param('id') id: string,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(id, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
