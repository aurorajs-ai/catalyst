/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ai-price.aurora.yaml
 */
import { GapFinderAiPriceDto } from '@api/gap-finder/ai-price';
import { GapFinderFindAiPriceByIdHandler } from '@app/gap-finder/ai-price';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Param, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] ai-price')
@Controller('gap-finder/ai-price/find')
@Auth('gapFinder.aiPrice.get')
export class GapFinderFindAiPriceByIdController {
  constructor(private readonly handler: GapFinderFindAiPriceByIdHandler) {}

  @Post(':id')
  @HttpCode(200)
  @ApiOperation({ summary: 'Find ai-price by id' })
  @ApiOkResponse({
    description: 'The record has been successfully requested.',
    type: GapFinderAiPriceDto,
  })
  async main(
    @Param('id') id: string,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ) {
    return await this.handler.main(id, constraint, {
      timezone,
    });
  }
}
