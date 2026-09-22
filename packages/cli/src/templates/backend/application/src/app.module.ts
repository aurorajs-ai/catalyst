import { BusinessPartnerPortalModule } from '@api/business-partner-portal/business-partner-portal.module.js';
import { CommonModule } from '@api/common/common.module.js';
import { FixtureModule } from '@api/fixture/fixture.module.js';
import { ProductionPlanningModule } from '@api/production-planning/production-planning.module.js';
import { ReportingModule } from '@api/reporting/reporting.module.js';
import { StorageAccountModule } from '@api/storage-account/storage-account.module.js';
import { CoreModule } from '@aurora/core.module.js';
import {
  AuthenticationModule,
  HandlerRegistryModule,
  HealthModule,
} from '@aurora/modules/index.js';
import { BridgesModule } from '@bridges/bridges.module.js';
import {
  auroraDrizzleRelations,
  auroraDrizzleSchema,
  auroraFieldSchemas,
  DrizzleMigrationsModule,
} from '@config/drizzle/index.js';
import { Module } from '@nestjs/common';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';

@Module({
  imports: [
    // group 12.2 (HR-PORTS-001 fix): app.module.ts is the ONE composition
    // root allowed to know about every BC's schema/relations — it assembles
    // them (via `@config/drizzle`, NOT `@aurora/`) and hands the merged
    // `{ schema, relations }` into CoreModule.forRoot(). `@aurora/` stays
    // wholesale-replaceable with zero app-specific knowledge.
    CoreModule.forRoot({
      relations: auroraDrizzleRelations,
      schema: auroraDrizzleSchema,
      // guard-masked-properties-in-query-dsl — activates the masked-property query guard. EVERY
      // aggregate is registered, not only the four that declare a secret/password property: the
      // guard follows relation edges through the PARENT's schema, so an unregistered parent leaves
      // every masked child behind it queryable (see aurora-field-schemas.ts).
      maskedPropertySchemas: auroraFieldSchemas,
    }),
    DrizzleMigrationsModule,
    AuthenticationModule,
    BridgesModule,
    HandlerRegistryModule,
    HealthModule,
    ReportingModule,
    BusinessPartnerPortalModule,
    StorageAccountModule,
    ProductionPlanningModule,
    CommonModule,
    FixtureModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
