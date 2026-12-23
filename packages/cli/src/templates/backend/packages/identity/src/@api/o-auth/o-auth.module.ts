/**
 * @aurora-catalyst-generated
 * @source blueprint/o-auth
 */
import {
  OAuthFlowsHandlers,
  OAuthFlowsServices,
  PkceVerifierStoreService,
} from '@app/o-auth/flows/index.js';
import { OAuthHandlers, OAuthRepositories, OAuthServices } from '@app/o-auth/index.js';
import { boundedContexts, permissions } from '@app/o-auth/o-auth.seed.js';
import { TokenRetentionService } from '@app/o-auth/shared/index.js';
import { AuthenticationModule } from '@aurora/modules/index.js';
import { SharedModule } from '@aurora/shared.module.js';
import { BoundedContextDeclaration } from '@aurorajs.dev/core-back';
import { OAuthAccessTokenStateReaderAdapter } from '@bridges/o-auth/access-token/adapters/index.js';
import { OAuthApplicationProvisionerAdapter } from '@bridges/o-auth/application/adapters/index.js';
import { OAuthBrowserSessionResolverAdapter } from '@bridges/o-auth/browser-session/adapters/index.js';
import { OAuthClientReaderAdapter } from '@bridges/o-auth/client/adapters/index.js';
import { OAuthAccountSessionRevokerAdapter } from '@bridges/o-auth/session/adapters/index.js';
import { HttpModule } from '@nestjs/axios';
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
import { OAuthCentralApplicationInitializer } from './o-auth-central-application.initializer.js';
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
    // manually maintained, re-apply after regen: `OAuthBrowserSessionController` needs
    // HttpService, and the SharedModule of a scaffolded project exports no HttpModule.
    HttpModule,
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
    // manually maintained, re-apply after regen
    OAuthCentralApplicationInitializer,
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
    // manually maintained, re-apply after regen — server-side PKCE verifier store.
    // Stores the code_verifier keyed by state for the Authorization Code flow.
    // Design: in-memory Map + 5-min TTL + single-use take.
    // Swap for a Redis-backed impl (same interface) when multi-replica BFF is needed.
    //
    // useFactory (not a bare class provider): the constructor takes a primitive `ttlMs`
    // param. Nest resolves deps by `design:paramtypes` and does NOT honor TS default
    // values, so `providers: [PkceVerifierStoreService]` would make it try to resolve a
    // `Number` provider and throw UnknownDependenciesException at boot. The factory
    // constructs it explicitly with the default TTL; unit tests still `new` it with a
    // short TTL directly.
    {
      provide: PkceVerifierStoreService,
      useFactory: (): PkceVerifierStoreService => new PkceVerifierStoreService(),
    },
    OAuthClientReaderAdapter,
    OAuthApplicationProvisionerAdapter,
    OAuthAccessTokenStateReaderAdapter,
    OAuthAccountSessionRevokerAdapter,
    // manually maintained, re-apply after regen
    OAuthBrowserSessionResolverAdapter,
    ...OAuthSessionApiResolvers,
    ...OAuthBrowserSessionApiResolvers,
  ],
  exports: [
    OAuthClientReaderAdapter,
    OAuthApplicationProvisionerAdapter,
    OAuthAccessTokenStateReaderAdapter,
    OAuthAccountSessionRevokerAdapter,
    // manually maintained, re-apply after regen
    OAuthBrowserSessionResolverAdapter,
  ],
})
export class OAuthModule {}
