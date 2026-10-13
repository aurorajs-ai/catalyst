/**
 * @aurora-catalyst-generated
 * @source cliter/iam
 *
 * MANUALLY MAINTAINED — re-apply after regen:
 *   - ReportEngineModule.forFeature([accountsByRoleCube]): contributes iam's report cube to
 *     the single registry owned by `@api/reporting/reporting.module.ts`'s `forRoot()`
 *     (design D13/D14). The cube lives in `@app/iam/shared/cubes/` — the BC that owns its
 *     fact table (`iam_account`) — NOT in reporting. iam has no DI relationship with
 *     reporting's module: `ReportRegistry` finds this contribution via discovery. If this
 *     import is ever removed, `accounts-by-role`'s report rows are deleted as orphans at the
 *     next boot (see `ReportingSystemReportLoaderService`).
 *   - IamSeeder: seeds the `iam.twoFactor.required` key-value (forced two-factor policy).
 *   - IamGetAccountsService export: a curated export (HR-BRIDGES-003, E3) injected by
 *     `IamOperatorAccountReaderAdapter`, which the production-planning package registers in
 *     BridgesModule. Without it that adapter fails to resolve at boot.
 */
import { IamAccountUpdatedCacheInvalidatorSubscriber } from '@app/iam/account/application/update/subscribers/iam-account-updated-cache-invalidator.subscriber.js';
import { IamGetAccountsService } from '@app/iam/account/index.js';
import { boundedContexts, permissions } from '@app/iam/iam.seed.js';
import { IamHandlers, IamRepositories, IamServices } from '@app/iam/index.js';
import {
  accountsByRoleCube,
  IamBoundedContextDeclarationCollector,
} from '@app/iam/shared/index.js';
import { ReportEngineModule } from '@aurora/modules/index.js';
import { SharedModule } from '@aurora/shared.module.js';
import { BoundedContextDeclaration } from '@aurorajs.dev/core-back';
import {
  IamAccountLoaderAdapter,
  IamAccountProvisionerAdapter,
} from '@bridges/iam/account/adapters/index.js';
import { IamBoundedContextWriterAdapter } from '@bridges/iam/bounded-context/adapters/index.js';
import { IamPermissionWriterAdapter } from '@bridges/iam/permission/adapters/index.js';
import { IamTenantWriterAdapter } from '@bridges/iam/tenant/adapters/index.js';
import {
  IamCredentialVerifierAdapter,
  IamSecondFactorAdapter,
} from '@bridges/iam/user/adapters/index.js';
import { Module } from '@nestjs/common';
import { DiscoveryModule } from '@nestjs/core';
import { IamAccountApiControllers, IamAccountApiResolvers } from './account/index.js';
import {
  IamBoundedContextApiControllers,
  IamBoundedContextApiResolvers,
} from './bounded-context/index.js';
import { IamBootstrapSeeder } from './iam-bootstrap.seeder.js';
import { IamSeeder } from './iam.seeder.js';
import {
  IamPermissionRoleApiControllers,
  IamPermissionRoleApiResolvers,
} from './permission-role/index.js';
import { IamPermissionApiControllers, IamPermissionApiResolvers } from './permission/index.js';
import { IamRoleAccountApiControllers, IamRoleAccountApiResolvers } from './role-account/index.js';
import { IamRoleApiControllers, IamRoleApiResolvers } from './role/index.js';
import { IamTagApiControllers, IamTagApiResolvers } from './tag/index.js';
import {
  IamTenantAccountApiControllers,
  IamTenantAccountApiResolvers,
} from './tenant-account/index.js';
import { IamTenantApiControllers, IamTenantApiResolvers } from './tenant/index.js';
import { IamUserApiControllers, IamUserApiResolvers } from './user/index.js';

@Module({
  imports: [DiscoveryModule, SharedModule, ReportEngineModule.forFeature([accountsByRoleCube])],
  controllers: [
    ...IamTagApiControllers,
    ...IamBoundedContextApiControllers,
    ...IamPermissionApiControllers,
    ...IamPermissionRoleApiControllers,
    ...IamRoleApiControllers,
    ...IamRoleAccountApiControllers,
    ...IamAccountApiControllers,
    ...IamTenantAccountApiControllers,
    ...IamTenantApiControllers,
    ...IamUserApiControllers,
  ],
  providers: [
    {
      provide: BoundedContextDeclaration,
      useValue: new BoundedContextDeclaration(boundedContexts, permissions),
    },
    IamBootstrapSeeder,
    IamSeeder,
    // Registers every BoundedContextDeclaration in the app. Not exported: nothing injects it.
    IamBoundedContextDeclarationCollector,
    ...IamHandlers,
    ...IamServices,
    ...IamRepositories,
    ...IamTagApiResolvers,
    ...IamBoundedContextApiResolvers,
    ...IamPermissionApiResolvers,
    ...IamPermissionRoleApiResolvers,
    ...IamRoleApiResolvers,
    ...IamRoleAccountApiResolvers,
    ...IamAccountApiResolvers,
    ...IamTenantAccountApiResolvers,
    ...IamTenantApiResolvers,
    ...IamUserApiResolvers,
    // Manually maintained — zero-leak cross-BC pattern (see skill catalyst-cross-bounded-context-ports).
    // The adapter files live in @bridges/iam/<module>/adapters/ (the canonical cross-BC home,
    // which IS part of the iam BC) but are REGISTERED here in IamModule, not in BridgesModule.
    // This lets them inject internal iam services (IamFindUserByUsernamePasswordService,
    // IamFindAccountService) intra-module — no leaky exports needed. Only the adapters are
    // exported below; BridgesModule's bridge providers map the port tokens via `useExisting`.
    IamCredentialVerifierAdapter,
    IamSecondFactorAdapter,
    IamAccountLoaderAdapter,
    IamAccountProvisionerAdapter,
    IamBoundedContextWriterAdapter,
    IamPermissionWriterAdapter,
    IamTenantWriterAdapter,
    // Event listener (not a cross-BC port implementation, unlike the adapters above): listens
    // for `iam.account.updated` and evicts the authentication BC's JWT account cache via the
    // already-global ACCOUNT_CACHE_INVALIDATOR token, so a role/tenant scope change on an
    // account takes effect on the account's very next authenticated request.
    IamAccountUpdatedCacheInvalidatorSubscriber,
  ],
  exports: [
    IamCredentialVerifierAdapter,
    IamSecondFactorAdapter,
    IamAccountLoaderAdapter,
    IamAccountProvisionerAdapter,
    IamBoundedContextWriterAdapter,
    IamPermissionWriterAdapter,
    IamTenantWriterAdapter,
    // Curated export (HR-BRIDGES-003, E3): an adapter of an optional package injects it from BridgesModule.
    IamGetAccountsService,
  ],
})
export class IamModule {}
