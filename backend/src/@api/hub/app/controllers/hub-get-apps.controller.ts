/**
 * @aurora-catalyst-generated
 * @source cliter/hub/app.aurora.yaml
 */
import { HubAppDto } from '@api/hub/app';
import { HubGetAppsHandler } from '@app/hub/app';
import { Auth } from '@aurora/decorators';
import { Timezone } from '@aurorajs.dev/core-back';
import { QueryStatement } from '@aurorajs.dev/core-common';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[hub] app')
@Controller('hub/apps/get')
// FIX 3: hub.dashboard.access gates all user-facing dashboard endpoints.
// Re-apply after regen — bare @Auth() was replaced with the scoped permission.
@Auth('hub.dashboard.access')
export class HubGetAppsController {
  constructor(private readonly handler: HubGetAppsHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Get apps according to query' })
  @ApiOkResponse({ description: 'The records has been found successfully.', type: [HubAppDto] })
  @ApiBody({ type: QueryStatement })
  @ApiQuery({ name: 'query', type: QueryStatement })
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
