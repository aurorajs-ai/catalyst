/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/fx-rate.aurora.yaml
 */
import { GapFinderFxRateDto, GapFinderUpdateFxRateByIdDto } from '@api/gap-finder/fx-rate';
import { GapFinderUpdateFxRateByIdHandler } from '@app/gap-finder/fx-rate';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] fx-rate')
@Controller('gap-finder/fx-rate/update')
@Auth('gapFinder.fxRate.update')
export class GapFinderUpdateFxRateByIdController {
  constructor(private readonly handler: GapFinderUpdateFxRateByIdHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update fx-rate by id' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: GapFinderFxRateDto,
  })
  async main(
    @Body() payload: GapFinderUpdateFxRateByIdDto,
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
