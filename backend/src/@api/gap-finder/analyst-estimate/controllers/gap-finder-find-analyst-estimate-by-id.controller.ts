/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/analyst-estimate.aurora.yaml
 */
import { GapFinderAnalystEstimateDto } from '@api/gap-finder/analyst-estimate';
import { GapFinderFindAnalystEstimateByIdHandler } from '@app/gap-finder/analyst-estimate';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Param, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] analyst-estimate')
@Controller('gap-finder/analyst-estimate/find')
@Auth('gapFinder.analystEstimate.get')
export class GapFinderFindAnalystEstimateByIdController {
  constructor(private readonly handler: GapFinderFindAnalystEstimateByIdHandler) {}

  @Post(':id')
  @HttpCode(200)
  @ApiOperation({ summary: 'Find analyst-estimate by id' })
  @ApiOkResponse({
    description: 'The record has been successfully requested.',
    type: GapFinderAnalystEstimateDto,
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
