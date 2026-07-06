export * from './backtest-runner.service';
export * from './backtest-runner.types';
export * from './gap-finder-realized-return.service';

import { BacktestRunner } from './backtest-runner.service';
import { GapFinderRealizedReturnService } from './gap-finder-realized-return.service';

/** Spread into the generated gap-finder.module.ts (barrel-and-spread, HR-CODEGEN-001). */
export const GapFinderBacktestServices = [BacktestRunner, GapFinderRealizedReturnService];
