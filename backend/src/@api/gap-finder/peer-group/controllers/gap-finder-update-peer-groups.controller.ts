/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/peer-group.aurora.yaml
 */
import { GapFinderPeerGroupDto, GapFinderUpdatePeerGroupsDto } from '@api/gap-finder/peer-group';
import { GapFinderUpdatePeerGroupsHandler } from '@app/gap-finder/peer-group';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] peer-group')
@Controller('gap-finder/peer-groups/update')
@Auth('gapFinder.peerGroup.update')
export class GapFinderUpdatePeerGroupsController {
  constructor(private readonly handler: GapFinderUpdatePeerGroupsHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update peer-groups' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: GapFinderPeerGroupDto,
  })
  async main(
    @Body('payload') payload: GapFinderUpdatePeerGroupsDto,
    @Body('query') queryStatement?: QueryStatement,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, queryStatement, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
