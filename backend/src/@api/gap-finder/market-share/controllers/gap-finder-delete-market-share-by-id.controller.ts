/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/market-share.aurora.yaml
 */
import { GapFinderMarketShareDto } from '@api/gap-finder/market-share';
import { GapFinderDeleteMarketShareByIdHandler } from '@app/gap-finder/market-share';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Delete, Param } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] market-share')
@Controller('gap-finder/market-share/delete')
@Auth('gapFinder.marketShare.delete')
export class GapFinderDeleteMarketShareByIdController {
  constructor(private readonly handler: GapFinderDeleteMarketShareByIdHandler) {}

  @Delete(':id')
  @ApiOperation({ summary: 'Delete market-share by id' })
  @ApiOkResponse({
    description: 'The record has been deleted successfully.',
    type: GapFinderMarketShareDto,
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
