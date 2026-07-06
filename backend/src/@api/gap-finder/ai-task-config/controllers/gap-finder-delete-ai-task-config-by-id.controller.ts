/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ai-task-config.aurora.yaml
 */
import { GapFinderAiTaskConfigDto } from '@api/gap-finder/ai-task-config';
import { GapFinderDeleteAiTaskConfigByIdHandler } from '@app/gap-finder/ai-task-config';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Delete, Param } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] ai-task-config')
@Controller('gap-finder/ai-task-config/delete')
@Auth('gapFinder.aiTaskConfig.delete')
export class GapFinderDeleteAiTaskConfigByIdController {
  constructor(private readonly handler: GapFinderDeleteAiTaskConfigByIdHandler) {}

  @Delete(':id')
  @ApiOperation({ summary: 'Delete ai-task-config by id' })
  @ApiOkResponse({
    description: 'The record has been deleted successfully.',
    type: GapFinderAiTaskConfigDto,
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
