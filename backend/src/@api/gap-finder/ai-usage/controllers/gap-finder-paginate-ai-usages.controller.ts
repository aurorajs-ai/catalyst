/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ai-usage.aurora.yaml
 */
import { GapFinderPaginateAiUsagesHandler } from '@app/gap-finder/ai-usage';
import { Auth } from '@aurora/decorators';
import { Pagination, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] ai-usage')
@Controller('gap-finder/ai-usages/paginate')
@Auth('gapFinder.aiUsage.get')
export class GapFinderPaginateAiUsagesController {
  constructor(private readonly handler: GapFinderPaginateAiUsagesHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Paginate ai-usages' })
  @ApiOkResponse({ description: 'The records has been paginated successfully.', type: Pagination })
  @ApiQuery({ name: 'queryStatement', type: Object })
  @ApiQuery({ name: 'constraint', type: Object })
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
