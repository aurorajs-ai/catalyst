/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ai-price.aurora.yaml
 */
import { GapFinderAiPriceDto } from '@api/gap-finder/ai-price';
import { GapFinderFindAiPriceHandler } from '@app/gap-finder/ai-price';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] ai-price')
@Controller('gap-finder/ai-price/find')
@Auth('gapFinder.aiPrice.get')
export class GapFinderFindAiPriceController {
  constructor(private readonly handler: GapFinderFindAiPriceHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Find ai-price according to query' })
  @ApiOkResponse({
    description: 'The record has been successfully created.',
    type: GapFinderAiPriceDto,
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
