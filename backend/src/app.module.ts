import { AuthorizationCodeModule } from '@api/authorization-code/authorization-code.module';
import { DashboardModule } from '@api/dashboard/dashboard.module';
import { HubModule } from '@api/hub/hub.module';
import { IamModule } from '@api/iam/iam.module';
import { NorthwindModule } from '@api/northwind/northwind.module';
import { OAuthModule } from '@api/o-auth/o-auth.module';
import { PartnerModule } from '@api/partner/partner.module';
import { QueueManagerModule } from '@api/queue-manager/queue-manager.module';
import { ReportingModule } from '@api/reporting/reporting.module';
import { SapIntegrationModule } from '@api/sap-integration/sap-integration.module';
import { ToolsModule } from '@api/tools/tools.module';
import { CoreModule } from '@aurora/core.module';
import { AuthenticationModule } from '@aurora/modules/authentication';
import { HandlerRegistryModule } from '@aurora/modules/handler-registry';
import { HealthModule } from '@aurora/modules/health';
import { BridgesModule } from '@bridges/bridges.module';
import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';

@Module({
  imports: [
    CoreModule,
    AuthenticationModule,
    BridgesModule,
    HandlerRegistryModule,
    HealthModule,
    QueueManagerModule,
    IamModule,
    AuthorizationCodeModule,
    OAuthModule,
    HubModule,
    NorthwindModule,
    DashboardModule,
    SapIntegrationModule,
    PartnerModule,
    ToolsModule,
    ReportingModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
