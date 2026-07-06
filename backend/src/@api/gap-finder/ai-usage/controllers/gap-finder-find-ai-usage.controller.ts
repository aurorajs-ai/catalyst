/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ai-usage.aurora.yaml
 */
import { GapFinderAiUsageDto } from '@api/gap-finder/ai-usage';
import { GapFinderFindAiUsageHandler } from '@app/gap-finder/ai-usage';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] ai-usage')
@Controller('gap-finder/ai-usage/find')
@Auth('gapFinder.aiUsage.get')
export class GapFinderFindAiUsageController {
  constructor(private readonly handler: GapFinderFindAiUsageHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Find ai-usage according to query' })
  @ApiOkResponse({
    description: 'The record has been successfully created.',
    type: GapFinderAiUsageDto,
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
