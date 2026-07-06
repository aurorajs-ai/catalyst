import { ApiProperty } from '@nestjs/swagger';

/**
 * This app has NO global `ValidationPipe` (checked `main.ts`) and NO `class-validator`
 * dependency at all (checked `package.json` — zero installs, zero imports anywhere in `src/`).
 * `ComputeStudyHandler`/`IngestTickerHandler` document this as a deliberate choice: "payload
 * validation is a handler concern in this codebase." `class-validator` decorators on this DTO
 * would therefore be INERT — no pipe reads them, so they'd be a false sense of safety, not real
 * enforcement (see `catalyst-nestjs-primitives` review notes on this class). The real runtime
 * enforcement for `tickers` / `periodStart` / `periodEnd` / `rebalance` lives in
 * `BacktestRunner.assertValidRequest` + `expandWalkForwardDatesOrThrow`
 * (`@app/gap-finder/backtest/application/backtest-runner.service.ts`), mirroring the
 * `assertValidInput` pattern used by the sibling composite handlers.
 */
export class GapFinderRunBacktestDto {
  @ApiProperty({
    type: [String],
    description:
      'Target tickers backtested AS TARGETS (e.g. ["AAPL", "MSFT", ...]). Each ticker resolves ' +
      'its own peer group via the same assembler the live study flow uses.',
  })
  tickers: string[];

  @ApiProperty({
    type: String,
    description:
      'Free-text description of the simulated universe, persisted on backtest-run.universe ' +
      '(e.g. "AAPL + 9 peers, current universe"). Must flag survivorship bias when applicable.',
  })
  universe: string;

  @ApiProperty({ type: String, description: 'ISO date (yyyy-MM-dd) — walk-forward window start.' })
  periodStart: string;

  @ApiProperty({ type: String, description: 'ISO date (yyyy-MM-dd) — walk-forward window end.' })
  periodEnd: string;

  @ApiProperty({
    type: String,
    required: false,
    description: 'Rebalance cadence. Defaults to "QUARTERLY" — the only cadence supported today.',
  })
  rebalance?: string;

  @ApiProperty({
    type: Object,
    required: false,
    description:
      'Extra reproducibility parameters merged into backtest-run.params alongside the computed report.',
  })
  params?: Record<string, unknown>;
}
