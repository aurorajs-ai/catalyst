import { Module } from '@nestjs/common';
import { PassportModule } from '@nestjs/passport';
import { HUB_SESSION_MANAGER, JWT_SIGNER, ACCESS_TOKEN_STATE_READER, ACCOUNT_LOADER } from './domain/ports/index.js';
import { authenticationStrategyProvider } from './infrastructure/factory/authentication-strategy.factory.js';
import { hubSessionManagerProvider } from './infrastructure/providers/hub-session-manager.provider.js';
import { jwtSignerProvider } from './infrastructure/providers/jwt-signer.provider.js';
import { AccessTokenLivenessService } from './infrastructure/strategies/access-token-liveness.service.js';
import { AuroraHubConsumerAdapter } from './infrastructure/strategies/aurora-hub/index.js';
import { AuthenticationCacheInvalidatorAdapter } from './infrastructure/strategies/authentication-cache-invalidator.adapter.js';
import { JwtPassportStrategy } from './infrastructure/strategies/jwt-passport.strategy.js';
import { JwtSignerAdapter } from './infrastructure/strategies/local-provider/jwt-signer.adapter.js';
import { LocalProviderAdapter } from './infrastructure/strategies/local-provider/local-provider.adapter.js';
import { AuthenticationBootWarning } from './infrastructure/warnings/authentication-boot-warning.js';
import { AnonymousAccountLoaderAdapter } from './infrastructure/strategies/local-provider/anonymous-account-loader.adapter.js';
import { NullAccessTokenStateReaderAdapter } from './infrastructure/strategies/local-provider/null-access-token-state-reader.adapter.js';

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
 * `AuthenticationBootWarning` emits a prominent log on `onModuleInit` when
 * `OAUTH_STRATEGY=none` is active, mitigating the footgun of the new default.
 *
 * Tokens that cross the module boundary:
 *   - `JWT_SIGNER` — consumed by token-issuance services (password/refresh/authorization-code).
 *   - `HUB_SESSION_MANAGER` — consumed by `OAuthHubSessionService` (cookie sign/verify) and
 *     indirectly by controllers that read the hub_session cookie.
 *   - `AccessTokenLivenessService` — the access-token row + account check, consumed by
 *     `LocalProviderAdapter` and by WebSocket gateways at their handshake.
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
      AnonymousAccountLoaderAdapter,
      { provide: ACCOUNT_LOADER, useExisting: AnonymousAccountLoaderAdapter },
      NullAccessTokenStateReaderAdapter,
      { provide: ACCESS_TOKEN_STATE_READER, useExisting: NullAccessTokenStateReaderAdapter }
],
  exports: [
    JWT_SIGNER,
    HUB_SESSION_MANAGER,
    AuthenticationCacheInvalidatorAdapter,
    AccessTokenLivenessService,
  ],
})
export class AuthenticationModule {}
