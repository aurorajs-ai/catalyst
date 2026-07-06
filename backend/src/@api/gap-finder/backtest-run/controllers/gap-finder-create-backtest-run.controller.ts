/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/backtest-run.aurora.yaml
 */
import {
  GapFinderBacktestRunDto,
  GapFinderCreateBacktestRunDto,
} from '@api/gap-finder/backtest-run';
import { GapFinderCreateBacktestRunHandler } from '@app/gap-finder/backtest-run';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] backtest-run')
@Controller('gap-finder/backtest-run/create')
@Auth('gapFinder.backtestRun.create')
export class GapFinderCreateBacktestRunController {
  constructor(private readonly handler: GapFinderCreateBacktestRunHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create backtest-run' })
  @ApiCreatedResponse({
    description: 'The record has been successfully created.',
    type: GapFinderBacktestRunDto,
  })
  async main(
    @Body() payload: GapFinderCreateBacktestRunDto,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
