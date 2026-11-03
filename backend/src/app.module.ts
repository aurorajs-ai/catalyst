/**
 * @aurora-catalyst-generated
 * @source cliter/packages
 *
 * Composed from the installed package manifests on every render. Register project entries in
 * project.composition.ts instead of editing this file.
 */
import { AuthorizationCodeModule } from '@api/authorization-code/authorization-code.module.js';
import { AutomationModule } from '@api/automation/automation.module.js';
import { BusinessPartnerPortalModule } from '@api/business-partner-portal/business-partner-portal.module.js';
import { CommonModule } from '@api/common/common.module.js';
import { DashboardModule } from '@api/dashboard/dashboard.module.js';
import { FiscalModule } from '@api/fiscal/fiscal.module.js';
import { HubModule } from '@api/hub/hub.module.js';
import { ProductionPlanningModule } from '@api/production-planning/production-planning.module.js';
import { QueueManagerModule } from '@api/queue-manager/queue-manager.module.js';
import { ReportingModule } from '@api/reporting/reporting.module.js';
import { SapIntegrationModule } from '@api/sap-integration/sap-integration.module.js';
import { StorageAccountModule } from '@api/storage-account/storage-account.module.js';
import { CoreModule } from '@aurora/core.module.js';
import {
  AuthenticationModule,
  HandlerRegistryModule,
  HealthModule,
} from '@aurora/modules/index.js';
import { ManualModule } from '@aurora/modules/manual/index.js';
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
import { projectModules } from './project.composition.js';

@Module({
  imports: [
    // HR-PORTS-001: app.module.ts is the ONE composition root allowed to know about every BC's
    // schema/relations. It assembles them (via `@config/drizzle`, NOT `@aurora/`) and hands the
    // merged `{ schema, relations }` into CoreModule.forRoot(), so `@aurora/` stays
    // wholesale-replaceable with zero app-specific knowledge.
    CoreModule.forRoot({
      relations: auroraDrizzleRelations,
      schema: auroraDrizzleSchema,
      // Activates the masked-property query guard. EVERY aggregate is registered, not only the
      // ones declaring a secret: the guard follows relation edges through the PARENT's schema, so
      // an unregistered parent leaves every masked child behind it queryable.
      maskedPropertySchemas: auroraFieldSchemas,
    }),
    DrizzleMigrationsModule,
    AuthenticationModule,
    BridgesModule,
    HandlerRegistryModule,
    HealthModule,
    ManualModule,
    AuthorizationCodeModule,
    QueueManagerModule,
    AutomationModule,
    CommonModule,
    DashboardModule,
    FiscalModule,
    HubModule,
    ProductionPlanningModule,
    ReportingModule,
    SapIntegrationModule,
    StorageAccountModule,
    BusinessPartnerPortalModule,
    ...projectModules,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
