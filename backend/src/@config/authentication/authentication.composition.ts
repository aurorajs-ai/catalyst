/**
 * @aurora-catalyst-generated
 * @source blueprint/packages
 *
 * Composed from the installed package manifests on every render; it has no developer counterpart.
 */
import {
  AuthenticationJwtGuard,
  AuthorizationPermissionsGuard,
} from '@aurora/modules/authentication/infrastructure/guards/index.js';
import { Provider } from '@nestjs/common';

/**
 * Guards behind `@Auth`: `identity` is installed, so the JWT and permissions guards protect every
 * endpoint. Read by `@aurora/decorators/auth.decorator.ts`.
 */
export const authenticationGuards = [AuthenticationJwtGuard, AuthorizationPermissionsGuard];

/**
 * Local defaults of `AuthenticationModule`: none. `identity` binds the real `ACCOUNT_LOADER`,
 * `ACCESS_TOKEN_STATE_READER` and `BROWSER_SESSION_RESOLVER` through `BridgesModule`, and a
 * provider declared inside the module would shadow the global one. Spread by
 * `authentication.module.ts`, which stays a leaf (HR-MODGRAPH-001).
 */
export const authenticationLocalProviders: Provider[] = [];
