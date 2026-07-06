/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/backtest-run.aurora.yaml
 */
import {
  GapFinderBacktestRunDto,
  GapFinderCreateBacktestRunDto,
} from '@api/gap-finder/backtest-run';
import { GapFinderCreateBacktestRunsHandler } from '@app/gap-finder/backtest-run';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiBody, ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] backtest-run')
@Controller('gap-finder/backtest-runs/create')
@Auth('gapFinder.backtestRun.create')
export class GapFinderCreateBacktestRunsController {
  constructor(private readonly handler: GapFinderCreateBacktestRunsHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create backtest-runs in batch' })
  @ApiCreatedResponse({
    description: 'The records has been created successfully.',
    type: [GapFinderBacktestRunDto],
  })
  @ApiBody({ type: [GapFinderCreateBacktestRunDto] })
  async main(
    @Body() payload: GapFinderCreateBacktestRunDto[],
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
