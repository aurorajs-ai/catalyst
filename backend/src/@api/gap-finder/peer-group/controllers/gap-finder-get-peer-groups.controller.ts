/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/peer-group.aurora.yaml
 */
import { GapFinderPeerGroupDto } from '@api/gap-finder/peer-group';
import { GapFinderGetPeerGroupsHandler } from '@app/gap-finder/peer-group';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] peer-group')
@Controller('gap-finder/peer-groups/get')
@Auth('gapFinder.peerGroup.get')
export class GapFinderGetPeerGroupsController {
  constructor(private readonly handler: GapFinderGetPeerGroupsHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Get peer-groups according to query' })
  @ApiOkResponse({
    description: 'The records has been found successfully.',
    type: [GapFinderPeerGroupDto],
  })
  @ApiBody({ type: Object })
  @ApiQuery({ name: 'query', type: Object })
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
