/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/backtest-run.aurora.yaml
 */
import {
  GapFinderBacktestRunDto,
  GapFinderUpdateBacktestRunsDto,
} from '@api/gap-finder/backtest-run';
import { GapFinderUpdateBacktestRunsHandler } from '@app/gap-finder/backtest-run';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] backtest-run')
@Controller('gap-finder/backtest-runs/update')
@Auth('gapFinder.backtestRun.update')
export class GapFinderUpdateBacktestRunsController {
  constructor(private readonly handler: GapFinderUpdateBacktestRunsHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update backtest-runs' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: GapFinderBacktestRunDto,
  })
  async main(
    @Body('payload') payload: GapFinderUpdateBacktestRunsDto,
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
