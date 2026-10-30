import { manualProviderBindings } from '@config/manual/index.js';
import { Module } from '@nestjs/common';
import { ManualCatalogSectionReader, ManualHandlers } from './application/index.js';
import { ManualSectionReader } from './domain/index.js';
import {
  DEFAULT_MANUAL_ASSETS_DIR,
  MANUAL_ASSETS_DIR,
  ManualCatalogService,
} from './infrastructure/index.js';
import { ManualResolvers } from './resolvers/index.js';

/**
 * Serves the compiled in-app manual over GraphQL. The compiled JSON is a build output
 * (`assets/manual/`); a project without it simply has an empty manual. Tests replace
 * `MANUAL_ASSETS_DIR` to point at a fixture directory.
 */
@Module({
  providers: [
    { provide: MANUAL_ASSETS_DIR, useValue: DEFAULT_MANUAL_ASSETS_DIR },
    ManualCatalogService,
    ...manualProviderBindings,
    ...ManualHandlers,
    ...ManualResolvers,
    // Read port for consumers outside `@aurora` (HR-PORTS-001); no assistant is bound here.
    { provide: ManualSectionReader, useClass: ManualCatalogSectionReader },
  ],
  exports: [ManualSectionReader],
})
export class ManualModule {}
