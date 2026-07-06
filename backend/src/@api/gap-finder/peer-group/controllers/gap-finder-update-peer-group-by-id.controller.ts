/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/peer-group.aurora.yaml
 */
import { GapFinderPeerGroupDto, GapFinderUpdatePeerGroupByIdDto } from '@api/gap-finder/peer-group';
import { GapFinderUpdatePeerGroupByIdHandler } from '@app/gap-finder/peer-group';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] peer-group')
@Controller('gap-finder/peer-group/update')
@Auth('gapFinder.peerGroup.update')
export class GapFinderUpdatePeerGroupByIdController {
  constructor(private readonly handler: GapFinderUpdatePeerGroupByIdHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update peer-group by id' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: GapFinderPeerGroupDto,
  })
  async main(
    @Body() payload: GapFinderUpdatePeerGroupByIdDto,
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
