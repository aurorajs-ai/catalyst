/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ai-usage.aurora.yaml
 */
import { GapFinderAiUsageDto } from '@api/gap-finder/ai-usage';
import { GapFinderDeleteAiUsagesHandler } from '@app/gap-finder/ai-usage';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Delete } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] ai-usage')
@Controller('gap-finder/ai-usages/delete')
@Auth('gapFinder.aiUsage.delete')
export class GapFinderDeleteAiUsagesController {
  constructor(private readonly handler: GapFinderDeleteAiUsagesHandler) {}

  @Delete()
  @ApiOperation({ summary: 'Delete ai-usages in batch according to query' })
  @ApiOkResponse({
    description: 'The records has been deleted successfully.',
    type: [GapFinderAiUsageDto],
  })
  @ApiBody({ type: Object })
  @ApiQuery({ name: 'query', type: Object })
  async main(
    @Body('query') queryStatement?: QueryStatement,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
