/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ai-task-config.aurora.yaml
 */
import { GapFinderAiTaskConfigDto } from '@api/gap-finder/ai-task-config';
import { GapFinderGetAiTaskConfigsHandler } from '@app/gap-finder/ai-task-config';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] ai-task-config')
@Controller('gap-finder/ai-task-configs/get')
@Auth('gapFinder.aiTaskConfig.get')
export class GapFinderGetAiTaskConfigsController {
  constructor(private readonly handler: GapFinderGetAiTaskConfigsHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Get ai-task-configs according to query' })
  @ApiOkResponse({
    description: 'The records has been found successfully.',
    type: [GapFinderAiTaskConfigDto],
  })
  @ApiBody({ type: Object })
  @ApiQuery({ name: 'query', type: Object })
  async main(
    @Body('query') queryStatement?: QueryStatement,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ) {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
