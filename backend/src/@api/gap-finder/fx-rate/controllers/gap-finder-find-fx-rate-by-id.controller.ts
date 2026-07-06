/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/fx-rate.aurora.yaml
 */
import { GapFinderFxRateDto } from '@api/gap-finder/fx-rate';
import { GapFinderFindFxRateByIdHandler } from '@app/gap-finder/fx-rate';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Param, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] fx-rate')
@Controller('gap-finder/fx-rate/find')
@Auth('gapFinder.fxRate.get')
export class GapFinderFindFxRateByIdController {
  constructor(private readonly handler: GapFinderFindFxRateByIdHandler) {}

  @Post(':id')
  @HttpCode(200)
  @ApiOperation({ summary: 'Find fx-rate by id' })
  @ApiOkResponse({
    description: 'The record has been successfully requested.',
    type: GapFinderFxRateDto,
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
