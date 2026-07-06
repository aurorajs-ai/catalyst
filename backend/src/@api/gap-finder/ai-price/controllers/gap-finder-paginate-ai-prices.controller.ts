/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ai-price.aurora.yaml
 */
import { GapFinderPaginateAiPricesHandler } from '@app/gap-finder/ai-price';
import { Auth } from '@aurora/decorators';
import { Pagination, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] ai-price')
@Controller('gap-finder/ai-prices/paginate')
@Auth('gapFinder.aiPrice.get')
export class GapFinderPaginateAiPricesController {
  constructor(private readonly handler: GapFinderPaginateAiPricesHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Paginate ai-prices' })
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
