/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ai-usage.aurora.yaml
 */
import { GapFinderAiUsageDto } from '@api/gap-finder/ai-usage';
import { GapFinderFindAiUsageByIdHandler } from '@app/gap-finder/ai-usage';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Param, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] ai-usage')
@Controller('gap-finder/ai-usage/find')
@Auth('gapFinder.aiUsage.get')
export class GapFinderFindAiUsageByIdController {
  constructor(private readonly handler: GapFinderFindAiUsageByIdHandler) {}

  @Post(':id')
  @HttpCode(200)
  @ApiOperation({ summary: 'Find ai-usage by id' })
  @ApiOkResponse({
    description: 'The record has been successfully requested.',
    type: GapFinderAiUsageDto,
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
