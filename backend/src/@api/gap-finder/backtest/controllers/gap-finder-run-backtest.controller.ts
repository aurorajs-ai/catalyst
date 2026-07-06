import { BacktestRunner, RunBacktestResponse } from '@app/gap-finder/backtest';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { GapFinderRunBacktestDto } from '../dto/gap-finder-run-backtest.dto';

/**
 * Thin REST transport for the walk-forward backtest flow (HR-FLOWS-001, spec "A thin
 * authenticated REST endpoint kicks a run"): parses the body, calls `BacktestRunner` directly,
 * returns its response. No walk-forward logic, no persistence, no metrics math here — the
 * runner owns the entire lifecycle (QUEUED→RUNNING→DONE/FAILED) and the report. INLINE per v1a
 * (design D1, ~320 computes) — the nightly cron wrapper (NFR-07) is a later phase.
 */
@ApiTags('[gap-finder] backtest')
@Controller('gap-finder/backtest')
@Auth('gapFinder.backtestRun.create')
export class GapFinderRunBacktestController {
  constructor(private readonly runner: BacktestRunner) {}

  @Post('run')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Run a walk-forward backtest inline and return its metrics report' })
  @ApiOkResponse({
    description: 'The run lifecycle outcome (DONE/FAILED) plus the monotonicity/spread report.',
  })
  async main(
    @Body() payload: GapFinderRunBacktestDto,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<RunBacktestResponse> {
    return await this.runner.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
