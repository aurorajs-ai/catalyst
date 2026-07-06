/**
 * Hand-maintained — gap-finder engine flow API surface (transports only).
 */

// 1 - export controllers
export { GapFinderComputeStudyController };

// 2 - export dto
export * from './dto/gap-finder-compute-study.dto';

// 3 - import controllers
import { GapFinderComputeStudyController } from './controllers/gap-finder-compute-study.controller';

export const GapFinderEngineApiControllers = [GapFinderComputeStudyController];
