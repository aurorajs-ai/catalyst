/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ai-price.aurora.yaml
 */
import { GapFinderAiPriceDto, GapFinderUpdateAiPricesDto } from '@api/gap-finder/ai-price';
import { GapFinderUpdateAiPricesHandler } from '@app/gap-finder/ai-price';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] ai-price')
@Controller('gap-finder/ai-prices/update')
@Auth('gapFinder.aiPrice.update')
export class GapFinderUpdateAiPricesController {
  constructor(private readonly handler: GapFinderUpdateAiPricesHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update ai-prices' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: GapFinderAiPriceDto,
  })
  async main(
    @Body('payload') payload: GapFinderUpdateAiPricesDto,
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
