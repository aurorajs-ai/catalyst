/**
 * Hand-maintained — gap-finder ingestion flow API surface (transports only).
 */

// 1 - export controllers
export { GapFinderIngestTickerController };

// 2 - export dto
export * from './dto/gap-finder-ingest-ticker.dto';

// 3 - import controllers
import { GapFinderIngestTickerController } from './controllers/gap-finder-ingest-ticker.controller';

export const GapFinderIngestionApiControllers = [GapFinderIngestTickerController];
