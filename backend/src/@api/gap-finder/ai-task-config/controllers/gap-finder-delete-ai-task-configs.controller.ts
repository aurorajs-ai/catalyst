/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ai-task-config.aurora.yaml
 */
import { GapFinderAiTaskConfigDto } from '@api/gap-finder/ai-task-config';
import { GapFinderDeleteAiTaskConfigsHandler } from '@app/gap-finder/ai-task-config';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Delete } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] ai-task-config')
@Controller('gap-finder/ai-task-configs/delete')
@Auth('gapFinder.aiTaskConfig.delete')
export class GapFinderDeleteAiTaskConfigsController {
  constructor(private readonly handler: GapFinderDeleteAiTaskConfigsHandler) {}

  @Delete()
  @ApiOperation({ summary: 'Delete ai-task-configs in batch according to query' })
  @ApiOkResponse({
    description: 'The records has been deleted successfully.',
    type: [GapFinderAiTaskConfigDto],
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
