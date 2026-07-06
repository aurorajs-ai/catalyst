/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ai-price.aurora.yaml
 */
import { GapFinderAiPriceDto, GapFinderUpdateAiPriceByIdDto } from '@api/gap-finder/ai-price';
import { GapFinderUpdateAiPriceByIdHandler } from '@app/gap-finder/ai-price';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] ai-price')
@Controller('gap-finder/ai-price/update')
@Auth('gapFinder.aiPrice.update')
export class GapFinderUpdateAiPriceByIdController {
  constructor(private readonly handler: GapFinderUpdateAiPriceByIdHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update ai-price by id' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: GapFinderAiPriceDto,
  })
  async main(
    @Body() payload: GapFinderUpdateAiPriceByIdDto,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
