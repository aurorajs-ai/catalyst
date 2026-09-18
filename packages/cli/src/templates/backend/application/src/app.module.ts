import { BusinessPartnerPortalModule } from '@api/business-partner-portal/business-partner-portal.module';
import { CommonModule } from '@api/common/common.module';
import { ProductionPlanningModule } from '@api/production-planning/production-planning.module';
import { ReportingModule } from '@api/reporting/reporting.module';
import { StorageAccountModule } from '@api/storage-account/storage-account.module';
import { CoreModule } from '@aurora/core.module';
import { AuthenticationModule, HandlerRegistryModule, HealthModule } from '@aurora/modules';
import { BridgesModule } from '@bridges/bridges.module';
import {
  auroraDrizzleRelations,
  auroraDrizzleSchema,
  auroraFieldSchemas,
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
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
