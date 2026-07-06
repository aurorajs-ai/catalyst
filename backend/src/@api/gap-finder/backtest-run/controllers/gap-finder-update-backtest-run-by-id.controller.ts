/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/backtest-run.aurora.yaml
 */
import {
  GapFinderBacktestRunDto,
  GapFinderUpdateBacktestRunByIdDto,
} from '@api/gap-finder/backtest-run';
import { GapFinderUpdateBacktestRunByIdHandler } from '@app/gap-finder/backtest-run';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] backtest-run')
@Controller('gap-finder/backtest-run/update')
@Auth('gapFinder.backtestRun.update')
export class GapFinderUpdateBacktestRunByIdController {
  constructor(private readonly handler: GapFinderUpdateBacktestRunByIdHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update backtest-run by id' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: GapFinderBacktestRunDto,
  })
  async main(
    @Body() payload: GapFinderUpdateBacktestRunByIdDto,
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
