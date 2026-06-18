import { AuthorizationCodeModule } from '@api/authorization-code/authorization-code.module';
import { DashboardModule } from '@api/dashboard/dashboard.module';
import { HubModule } from '@api/hub/hub.module';
import { IamModule } from '@api/iam/iam.module';
import { NorthwindModule } from '@api/northwind/northwind.module';
import { OAuthModule } from '@api/o-auth/o-auth.module';
import { CoreModule } from '@aurora/core.module';
import { AuthenticationModule } from '@aurora/modules/authentication';
import { BridgesModule } from '@bridges/bridges.module';
import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';

@Module({
  imports: [
    CoreModule,
    AuthenticationModule,
    BridgesModule,
    IamModule,
    AuthorizationCodeModule,
    OAuthModule,
    HubModule,
    NorthwindModule,
    DashboardModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
