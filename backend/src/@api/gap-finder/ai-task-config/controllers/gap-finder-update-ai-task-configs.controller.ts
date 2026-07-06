/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ai-task-config.aurora.yaml
 */
import {
  GapFinderAiTaskConfigDto,
  GapFinderUpdateAiTaskConfigsDto,
} from '@api/gap-finder/ai-task-config';
import { GapFinderUpdateAiTaskConfigsHandler } from '@app/gap-finder/ai-task-config';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] ai-task-config')
@Controller('gap-finder/ai-task-configs/update')
@Auth('gapFinder.aiTaskConfig.update')
export class GapFinderUpdateAiTaskConfigsController {
  constructor(private readonly handler: GapFinderUpdateAiTaskConfigsHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update ai-task-configs' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: GapFinderAiTaskConfigDto,
  })
  async main(
    @Body('payload') payload: GapFinderUpdateAiTaskConfigsDto,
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
