/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/peer-group.aurora.yaml
 */
import { GapFinderCreatePeerGroupDto, GapFinderPeerGroupDto } from '@api/gap-finder/peer-group';
import { GapFinderCreatePeerGroupsHandler } from '@app/gap-finder/peer-group';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiBody, ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] peer-group')
@Controller('gap-finder/peer-groups/create')
@Auth('gapFinder.peerGroup.create')
export class GapFinderCreatePeerGroupsController {
  constructor(private readonly handler: GapFinderCreatePeerGroupsHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create peer-groups in batch' })
  @ApiCreatedResponse({
    description: 'The records has been created successfully.',
    type: [GapFinderPeerGroupDto],
  })
  @ApiBody({ type: [GapFinderCreatePeerGroupDto] })
  async main(
    @Body() payload: GapFinderCreatePeerGroupDto[],
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
