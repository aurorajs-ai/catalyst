/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/fx-rate.aurora.yaml
 */
import { GapFinderFxRateDto, GapFinderUpdateFxRatesDto } from '@api/gap-finder/fx-rate';
import { GapFinderUpdateFxRatesHandler } from '@app/gap-finder/fx-rate';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] fx-rate')
@Controller('gap-finder/fx-rates/update')
@Auth('gapFinder.fxRate.update')
export class GapFinderUpdateFxRatesController {
  constructor(private readonly handler: GapFinderUpdateFxRatesHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update fx-rates' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: GapFinderFxRateDto,
  })
  async main(
    @Body('payload') payload: GapFinderUpdateFxRatesDto,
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
