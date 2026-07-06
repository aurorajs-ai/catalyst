export * from './fmp-source-registry.seeder';
export * from './fred-source-registry.seeder';
export * from './identity-resolver.service';
export * from './ingest-ticker.handler';
export * from './ingestion-response.types';
export * from './ingestion.service';
export * from './quarantine-rules';

import { FmpSourceRegistrySeeder } from './fmp-source-registry.seeder';
import { FredSourceRegistrySeeder } from './fred-source-registry.seeder';
import { IdentityResolver } from './identity-resolver.service';
import { IngestTickerHandler } from './ingest-ticker.handler';
import { IngestionService } from './ingestion.service';

/** Spread into the generated gap-finder.module.ts (barrel-and-spread, HR-CODEGEN-001). */
export const GapFinderIngestionHandlers = [IngestTickerHandler];
export const GapFinderIngestionServices = [
  IngestionService,
  IdentityResolver,
  FmpSourceRegistrySeeder,
  FredSourceRegistrySeeder,
];
