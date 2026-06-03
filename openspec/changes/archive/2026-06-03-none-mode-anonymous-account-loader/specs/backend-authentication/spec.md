## ADDED Requirements

### Requirement: A clean scaffold provides a framework-default `ACCOUNT_LOADER` so `none` mode boots without IAM

The published backend scaffold MUST provide a framework-default implementation of `IAccountLoader`, bound to the `ACCOUNT_LOADER` DI token, so that `AuthenticationModule` resolves its full dependency graph at bootstrap when no IAM bounded context is installed. The default adapter `AnonymousAccountLoaderAdapter` SHALL live at `backend/src/@aurora/modules/authentication/infrastructure/strategies/local-provider/anonymous-account-loader.adapter.ts`, SHALL implement `IAccountLoader`, and its `loadById()` SHALL return the value of `createAnonymousAccount()` for any `accountId`. The adapter MUST have zero imports from `@app/`, `@api/`, or any bounded context. The provider `{ provide: ACCOUNT_LOADER, useExisting: AnonymousAccountLoaderAdapter }` MUST be present in the scaffold's `authentication.module.ts` `providers` array.

#### Scenario: Clean scaffold boots in none mode without IAM

- **WHEN** the published scaffold's `AuthenticationModule` is compiled in a `TestingModule` with `OAUTH_STRATEGY=none`, no IAM module imported, and no `ACCOUNT_LOADER` override
- **THEN** the module instantiates without a NestJS dependency-resolution error
- **AND** `LocalProviderAdapter` receives `AnonymousAccountLoaderAdapter` for its `ACCOUNT_LOADER` constructor parameter

#### Scenario: The default loader yields the anonymous account

- **WHEN** `AnonymousAccountLoaderAdapter.loadById()` is called with any `accountId`
- **THEN** it resolves to the object produced by `createAnonymousAccount()`

### Requirement: The framework-default account loader is scaffold-only and never registered in the catalyst source module

The catalyst source `backend/src/@aurora/modules/authentication/authentication.module.ts` MUST NOT register the `{ provide: ACCOUNT_LOADER, useExisting: AnonymousAccountLoaderAdapter }` provider; that binding SHALL exist only in the published scaffold, inserted by the packager step in `scripts/packager/backend/application.mjs`. In a full install the IAM bridge SHALL remain the sole provider of `ACCOUNT_LOADER` via the `@Global() BridgesModule`. `AuthenticationModule` MUST remain a leaf module — its `imports` array SHALL NOT change — preserving HR-MODGRAPH-001.

#### Scenario: Source module has no anonymous provider

- **WHEN** the catalyst repo's `authentication.module.ts` is inspected after this change
- **THEN** its `providers` array does NOT contain an `ACCOUNT_LOADER` anonymous binding
- **AND** its `imports` array is unchanged (still a leaf)

#### Scenario: Full install under a JWT mode still resolves the IAM loader

- **WHEN** a full install (IAM bridge present) runs under `OAUTH_STRATEGY=local-provider`
- **THEN** `LocalProviderAdapter` resolves `ACCOUNT_LOADER` to the IAM account loader
- **AND** never to the anonymous default

#### Scenario: Packager injects the provider into the scaffold only

- **WHEN** the packager publishes the backend application template
- **THEN** the scaffold `authentication.module.ts` contains the anonymous `ACCOUNT_LOADER` provider and the import for `AnonymousAccountLoaderAdapter`
- **AND** the catalyst source `authentication.module.ts` remains unchanged
