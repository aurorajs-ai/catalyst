import { BusinessPartnerPortalModule } from '@api/business-partner-portal/business-partner-portal.module';
import { CommonModule } from '@api/common/common.module';
import { GapFinderModule } from '@api/gap-finder/gap-finder.module';
import { ProductionPlanningModule } from '@api/production-planning/production-planning.module';
import { ReportingModule } from '@api/reporting/reporting.module';
import { StorageAccountModule } from '@api/storage-account/storage-account.module';
import { CoreModule } from '@aurora/core.module';
import { AuthenticationModule, HandlerRegistryModule, HealthModule } from '@aurora/modules';
import { BridgesModule } from '@bridges/bridges.module';
import {
  auroraDrizzleRelations,
  auroraDrizzleSchema,
  DrizzleMigrationsModule,
} from '@config/drizzle';
import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';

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
    }),
    DrizzleMigrationsModule,
    AuthenticationModule,
    BridgesModule,
    HandlerRegistryModule,
    HealthModule,
    ReportingModule,
    GapFinderModule,
    BusinessPartnerPortalModule,
    StorageAccountModule,
    ProductionPlanningModule,
    CommonModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
