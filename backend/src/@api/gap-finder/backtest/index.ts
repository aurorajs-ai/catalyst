/**
 * Hand-maintained — gap-finder walk-forward backtest flow API surface (transport only).
 */

// 1 - export controllers
export { GapFinderRunBacktestController };

// 2 - export dto
export * from './dto/gap-finder-run-backtest.dto';

// 3 - import controllers
import { GapFinderRunBacktestController } from './controllers/gap-finder-run-backtest.controller';

export const GapFinderBacktestApiControllers = [GapFinderRunBacktestController];
