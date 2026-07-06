/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/peer-group.aurora.yaml
 */
import { GapFinderPeerGroupDto } from '@api/gap-finder/peer-group';
import { GapFinderFindPeerGroupHandler } from '@app/gap-finder/peer-group';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] peer-group')
@Controller('gap-finder/peer-group/find')
@Auth('gapFinder.peerGroup.get')
export class GapFinderFindPeerGroupController {
  constructor(private readonly handler: GapFinderFindPeerGroupHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Find peer-group according to query' })
  @ApiOkResponse({
    description: 'The record has been successfully created.',
    type: GapFinderPeerGroupDto,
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
