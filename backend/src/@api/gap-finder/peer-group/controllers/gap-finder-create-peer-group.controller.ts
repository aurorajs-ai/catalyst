/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/peer-group.aurora.yaml
 */
import { GapFinderCreatePeerGroupDto, GapFinderPeerGroupDto } from '@api/gap-finder/peer-group';
import { GapFinderCreatePeerGroupHandler } from '@app/gap-finder/peer-group';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] peer-group')
@Controller('gap-finder/peer-group/create')
@Auth('gapFinder.peerGroup.create')
export class GapFinderCreatePeerGroupController {
  constructor(private readonly handler: GapFinderCreatePeerGroupHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create peer-group' })
  @ApiCreatedResponse({
    description: 'The record has been successfully created.',
    type: GapFinderPeerGroupDto,
  })
  async main(
    @Body() payload: GapFinderCreatePeerGroupDto,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
