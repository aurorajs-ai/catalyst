/**
 * @aurora-catalyst-generated
 * @source blueprint/packages
 *
 * Composed from the installed package manifests on every render; it has no developer counterpart.
 */
import {
  ACCESS_TOKEN_STATE_READER,
  ACCOUNT_LOADER,
  BROWSER_SESSION_RESOLVER,
} from '@aurora/modules/authentication/domain/ports/index.js';
import { AnonymousAccountLoaderAdapter } from '@aurora/modules/authentication/infrastructure/strategies/local-provider/anonymous-account-loader.adapter.js';
import { NullAccessTokenStateReaderAdapter } from '@aurora/modules/authentication/infrastructure/strategies/local-provider/null-access-token-state-reader.adapter.js';
import { NullBrowserSessionResolverAdapter } from '@aurora/modules/authentication/infrastructure/strategies/local-provider/null-browser-session-resolver.adapter.js';
import {
  AuthenticationDisabledAdapterGuard,
  AuthorizationDisabledAdapterGuard,
} from '@aurorajs.dev/core-back';
import { Provider } from '@nestjs/common';

/**
 * Guards behind `@Auth`: `identity` is not installed, so both guards are the disabled ones and
 * every endpoint is open. Read by `@aurora/decorators/auth.decorator.ts`.
 */
export const authenticationGuards = [
  AuthenticationDisabledAdapterGuard,
  AuthorizationDisabledAdapterGuard,
];

/**
 * Local defaults of `AuthenticationModule`: an anonymous account loader, a null access-token
 * state reader that fails closed (the scaffold has no access-token table) and a null browser-session
 * resolver, so no cookie authenticates. Spread by `authentication.module.ts`, which stays a leaf
 * (HR-MODGRAPH-001).
 */
export const authenticationLocalProviders: Provider[] = [
  AnonymousAccountLoaderAdapter,
  { provide: ACCOUNT_LOADER, useExisting: AnonymousAccountLoaderAdapter },
  NullAccessTokenStateReaderAdapter,
  { provide: ACCESS_TOKEN_STATE_READER, useExisting: NullAccessTokenStateReaderAdapter },
  NullBrowserSessionResolverAdapter,
  { provide: BROWSER_SESSION_RESOLVER, useExisting: NullBrowserSessionResolverAdapter },
];
