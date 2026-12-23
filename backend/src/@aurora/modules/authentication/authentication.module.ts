import { authenticationLocalProviders } from '@config/authentication/index.js';
import { Module } from '@nestjs/common';
import { PassportModule } from '@nestjs/passport';
import { HUB_SESSION_MANAGER, JWT_SIGNER } from './domain/ports/index.js';
import { authenticationStrategyProvider } from './infrastructure/factory/authentication-strategy.factory.js';
import { hubSessionManagerProvider } from './infrastructure/providers/hub-session-manager.provider.js';
import { jwtSignerProvider } from './infrastructure/providers/jwt-signer.provider.js';
import { AccessTokenLivenessService } from './infrastructure/strategies/access-token-liveness.service.js';
import { AudienceConfinementService } from './infrastructure/strategies/audience-confinement.service.js';
import { AuroraHubConsumerAdapter } from './infrastructure/strategies/aurora-hub/index.js';
import { AuthenticationCacheInvalidatorAdapter } from './infrastructure/strategies/authentication-cache-invalidator.adapter.js';
import { BrowserSessionCredentialService } from './infrastructure/strategies/browser-session-credential.service.js';
import { JwtPassportStrategy } from './infrastructure/strategies/jwt-passport.strategy.js';
import { JwtSignerAdapter } from './infrastructure/strategies/local-provider/jwt-signer.adapter.js';
import { LocalProviderAdapter } from './infrastructure/strategies/local-provider/local-provider.adapter.js';
import { AuthenticationBootWarning } from './infrastructure/warnings/authentication-boot-warning.js';

/**
 * Leaf module: depends ONLY on `@nestjs/passport` + the cross-BC port tokens exposed by
 * the @Global() `BridgesModule`. Must NOT import application-level modules (`OAuthModule`,
 * `IamModule`, etc.) — doing so creates a circular dependency through `@aurora/decorators`,
 * which is imported by every `@Auth()`-decorated controller in the app.
 *
 * The `TokenRetentionService` (which needs OAuth repositories) lives at
 * `@app/o-auth/shared/services/token-retention.service` and is registered in `OAuthModule`,
 * not here, for the same reason.
 *
 * The local `ACCOUNT_LOADER` / `ACCESS_TOKEN_STATE_READER` / `BROWSER_SESSION_RESOLVER` defaults come from the
 * `@config/authentication` composition point: the scaffold declares them, a project with
 * `identity` declares none (a binding inside this module would shadow the global IAM bridge).
 *
 * The guard writes the identity into the request context that `RequestContextModule` opens, but it
 * depends only on the static core-back facade, so the module is NOT imported here (HR-MODGRAPH-001:
 * this module stays a leaf); `CoreModule.forRoot` composes it app-wide.
 *
 * `AuthenticationBootWarning` emits a prominent log on `onModuleInit` when
 * `OAUTH_STRATEGY=none` is active, mitigating the footgun of the new default.
 *
 * Tokens that cross the module boundary:
 *   - `JWT_SIGNER` — consumed by token-issuance services (password/refresh/authorization-code).
 *   - `HUB_SESSION_MANAGER` — consumed by `OAuthHubSessionService` (cookie sign/verify) and
 *     indirectly by controllers that read the hub_session cookie.
 *   - `AccessTokenLivenessService` — the access-token row + account check, consumed by
 *     `LocalProviderAdapter` and by WebSocket gateways at their handshake.
 *   - `BrowserSessionCredentialService` — the cookie session as the credential of a WebSocket.
 *   - `AudienceConfinementService` — confines an `MCP_RESOURCE_URL`-audience token to the MCP endpoint
 *     and the internal loopback call; owns the per-process secret the `mcp` package sends.
 *   - `AuthenticationCacheInvalidatorAdapter` — exported as a concrete class (zero-leak variant);
 *     `BridgesModule` maps `ACCOUNT_CACHE_INVALIDATOR` → this instance via `useExisting`.
 *     CACHE_MANAGER is global (SharedModule), so no extra imports are needed here.
 */
@Module({
  imports: [PassportModule.register({ defaultStrategy: 'jwt' })],
  providers: [
    AuroraHubConsumerAdapter,
    LocalProviderAdapter,
    JwtSignerAdapter,
    jwtSignerProvider,
    hubSessionManagerProvider,
    authenticationStrategyProvider,
    JwtPassportStrategy,
    AuthenticationBootWarning,
    AuthenticationCacheInvalidatorAdapter,
    AccessTokenLivenessService,
    AudienceConfinementService,
    BrowserSessionCredentialService,
    ...authenticationLocalProviders,
  ],
  exports: [
    JWT_SIGNER,
    HUB_SESSION_MANAGER,
    AuthenticationCacheInvalidatorAdapter,
    AccessTokenLivenessService,
    AudienceConfinementService,
    BrowserSessionCredentialService,
  ],
})
export class AuthenticationModule {}
