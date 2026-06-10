import { AuthorizationCodeModule } from '@api/authorization-code/authorization-code.module';
import { HubModule } from '@api/hub/hub.module';
import { IamModule } from '@api/iam/iam.module';
import { LibraryModule } from '@api/library/library.module';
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
    LibraryModule,
    OAuthModule,
    HubModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
