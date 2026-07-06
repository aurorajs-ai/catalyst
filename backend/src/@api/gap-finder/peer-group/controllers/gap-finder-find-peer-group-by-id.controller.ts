/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/peer-group.aurora.yaml
 */
import { GapFinderPeerGroupDto } from '@api/gap-finder/peer-group';
import { GapFinderFindPeerGroupByIdHandler } from '@app/gap-finder/peer-group';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Param, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] peer-group')
@Controller('gap-finder/peer-group/find')
@Auth('gapFinder.peerGroup.get')
export class GapFinderFindPeerGroupByIdController {
  constructor(private readonly handler: GapFinderFindPeerGroupByIdHandler) {}

  @Post(':id')
  @HttpCode(200)
  @ApiOperation({ summary: 'Find peer-group by id' })
  @ApiOkResponse({
    description: 'The record has been successfully requested.',
    type: GapFinderPeerGroupDto,
  })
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
