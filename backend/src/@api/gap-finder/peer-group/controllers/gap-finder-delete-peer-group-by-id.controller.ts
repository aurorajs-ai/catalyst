/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/peer-group.aurora.yaml
 */
import { GapFinderPeerGroupDto } from '@api/gap-finder/peer-group';
import { GapFinderDeletePeerGroupByIdHandler } from '@app/gap-finder/peer-group';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Delete, Param } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] peer-group')
@Controller('gap-finder/peer-group/delete')
@Auth('gapFinder.peerGroup.delete')
export class GapFinderDeletePeerGroupByIdController {
  constructor(private readonly handler: GapFinderDeletePeerGroupByIdHandler) {}

  @Delete(':id')
  @ApiOperation({ summary: 'Delete peer-group by id' })
  @ApiOkResponse({
    description: 'The record has been deleted successfully.',
    type: GapFinderPeerGroupDto,
  })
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
