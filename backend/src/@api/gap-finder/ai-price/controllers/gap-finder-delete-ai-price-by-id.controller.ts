/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ai-price.aurora.yaml
 */
import { GapFinderAiPriceDto } from '@api/gap-finder/ai-price';
import { GapFinderDeleteAiPriceByIdHandler } from '@app/gap-finder/ai-price';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Delete, Param } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] ai-price')
@Controller('gap-finder/ai-price/delete')
@Auth('gapFinder.aiPrice.delete')
export class GapFinderDeleteAiPriceByIdController {
  constructor(private readonly handler: GapFinderDeleteAiPriceByIdHandler) {}

  @Delete(':id')
  @ApiOperation({ summary: 'Delete ai-price by id' })
  @ApiOkResponse({
    description: 'The record has been deleted successfully.',
    type: GapFinderAiPriceDto,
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
