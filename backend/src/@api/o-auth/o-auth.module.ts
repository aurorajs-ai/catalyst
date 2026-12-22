/**
 * @aurora-catalyst-generated
 * @source blueprint/o-auth
 */
import { OAuthFlowsHandlers, OAuthFlowsServices } from '@app/o-auth/flows/index.js';
import { OAuthHandlers, OAuthRepositories, OAuthServices } from '@app/o-auth/index.js';
import { boundedContexts, permissions } from '@app/o-auth/o-auth.seed.js';
import { TokenRetentionService } from '@app/o-auth/shared/index.js';
import { AuthenticationModule } from '@aurora/modules/index.js';
import { SharedModule } from '@aurora/shared.module.js';
import { BoundedContextDeclaration } from '@aurorajs.dev/core-back';
import { OAuthAccessTokenStateReaderAdapter } from '@bridges/o-auth/access-token/adapters/index.js';
import { OAuthApplicationProvisionerAdapter } from '@bridges/o-auth/application/adapters/index.js';
import { OAuthClientReaderAdapter } from '@bridges/o-auth/client/adapters/index.js';
import { OAuthAccountSessionRevokerAdapter } from '@bridges/o-auth/session/adapters/index.js';
import { Module } from '@nestjs/common';
import { ScheduleModule } from '@nestjs/schedule';
import { ThrottlerModule } from '@nestjs/throttler';
import {
  OAuthAccessTokenApiControllers,
  OAuthAccessTokenApiResolvers,
} from './access-token/index.js';
import {
  OAuthApplicationClientApiControllers,
  OAuthApplicationClientApiResolvers,
} from './application-client/index.js';
import {
  OAuthApplicationApiControllers,
  OAuthApplicationApiResolvers,
} from './application/index.js';
import {
  OAuthAuthorizationCodeApiControllers,
  OAuthAuthorizationCodeApiResolvers,
} from './authorization-code/index.js';
import {
  OAuthBrowserSessionApiControllers,
  OAuthBrowserSessionApiResolvers,
} from './browser-session/index.js';
import { OAuthClientApiControllers, OAuthClientApiResolvers } from './client/index.js';
import { OAuthCredentialApiControllers, OAuthCredentialApiResolvers } from './credential/index.js';
import { OAuthFlowsApiControllers, OAuthFlowsApiResolvers } from './flows/index.js';
import { OAuthBootstrapSeeder } from './o-auth-bootstrap.seeder.js';
import { OAuthSeeder } from './o-auth.seeder.js';
import {
  OAuthRefreshTokenApiControllers,
  OAuthRefreshTokenApiResolvers,
} from './refresh-token/index.js';
import { OAuthScopeApiControllers, OAuthScopeApiResolvers } from './scope/index.js';
import { OAuthSessionApiControllers, OAuthSessionApiResolvers } from './session/index.js';

@Module({
  imports: [
    SharedModule,
    AuthenticationModule,
    ScheduleModule.forRoot(),
    ThrottlerModule.forRoot([{ name: 'default', limit: 100, ttl: 60_000 }]),
  ],
  controllers: [
    ...OAuthClientApiControllers,
    ...OAuthApplicationClientApiControllers,
    ...OAuthApplicationApiControllers,
    ...OAuthAccessTokenApiControllers,
    ...OAuthRefreshTokenApiControllers,
    ...OAuthAuthorizationCodeApiControllers,
    ...OAuthScopeApiControllers,
    ...OAuthCredentialApiControllers,
    ...OAuthFlowsApiControllers,
    ...OAuthSessionApiControllers,
    ...OAuthBrowserSessionApiControllers,
  ],
  providers: [
    {
      provide: BoundedContextDeclaration,
      useValue: new BoundedContextDeclaration(boundedContexts, permissions),
    },
    OAuthSeeder,
    OAuthBootstrapSeeder,
    ...OAuthHandlers,
    ...OAuthServices,
    ...OAuthRepositories,
    ...OAuthClientApiResolvers,
    ...OAuthApplicationClientApiResolvers,
    ...OAuthApplicationApiResolvers,
    ...OAuthAccessTokenApiResolvers,
    ...OAuthRefreshTokenApiResolvers,
    ...OAuthAuthorizationCodeApiResolvers,
    ...OAuthScopeApiResolvers,
    ...OAuthCredentialApiResolvers,
    ...OAuthFlowsApiResolvers,
    ...OAuthFlowsHandlers,
    ...OAuthFlowsServices,
    TokenRetentionService,
    OAuthClientReaderAdapter,
    OAuthApplicationProvisionerAdapter,
    OAuthAccessTokenStateReaderAdapter,
    OAuthAccountSessionRevokerAdapter,
    ...OAuthSessionApiResolvers,
    ...OAuthBrowserSessionApiResolvers,
  ],
  exports: [
    OAuthClientReaderAdapter,
    OAuthApplicationProvisionerAdapter,
    OAuthAccessTokenStateReaderAdapter,
    OAuthAccountSessionRevokerAdapter,
  ],
})
export class OAuthModule {}
