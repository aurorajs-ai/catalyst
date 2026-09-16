/**
 * @aurora-catalyst-generated
 * @source cliter/iam
 */
import { IamHandlers, IamRepositories, IamServices } from '@app/iam';
import { IamAccountUpdatedCacheInvalidatorSubscriber } from '@app/iam/account/application/update/subscribers/iam-account-updated-cache-invalidator.subscriber';
import { SharedModule } from '@aurora/shared.module';
import {
  IamAccountLoaderAdapter,
  IamAccountProvisionerAdapter,
  IamOperatorAccountReaderAdapter,
} from '@bridges/iam/account/adapters';
import {
  IamBoundedContextSeederAdapter,
  IamBoundedContextWriterAdapter,
} from '@bridges/iam/bounded-context/adapters';
import {
  IamPermissionSeederAdapter,
  IamPermissionWriterAdapter,
} from '@bridges/iam/permission/adapters';
import { IamTenantWriterAdapter } from '@bridges/iam/tenant/adapters';
import { IamCredentialVerifierAdapter } from '@bridges/iam/user/adapters';
import { Module } from '@nestjs/common';
import { IamAccountApiControllers, IamAccountApiResolvers } from './account';
import { IamBoundedContextApiControllers, IamBoundedContextApiResolvers } from './bounded-context';
import { IamBootstrapSeeder } from './iam-bootstrap.seeder';
import { IamSeeder } from './iam.seeder';
import { IamPermissionApiControllers, IamPermissionApiResolvers } from './permission';
import { IamPermissionRoleApiControllers, IamPermissionRoleApiResolvers } from './permission-role';
import { IamRoleApiControllers, IamRoleApiResolvers } from './role';
import { IamRoleAccountApiControllers, IamRoleAccountApiResolvers } from './role-account';
import { IamTagApiControllers, IamTagApiResolvers } from './tag';
import { IamTenantApiControllers, IamTenantApiResolvers } from './tenant';
import { IamTenantAccountApiControllers, IamTenantAccountApiResolvers } from './tenant-account';
import { IamUserApiControllers, IamUserApiResolvers } from './user';

@Module({
  imports: [SharedModule],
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
    IamSeeder,
    IamBootstrapSeeder,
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
    IamAccountLoaderAdapter,
    IamAccountProvisionerAdapter,
    IamOperatorAccountReaderAdapter,
    IamBoundedContextSeederAdapter,
    IamBoundedContextWriterAdapter,
    IamPermissionSeederAdapter,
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
    IamAccountLoaderAdapter,
    IamAccountProvisionerAdapter,
    IamOperatorAccountReaderAdapter,
    IamBoundedContextSeederAdapter,
    IamBoundedContextWriterAdapter,
    IamPermissionSeederAdapter,
    IamPermissionWriterAdapter,
    IamTenantWriterAdapter,
  ],
})
export class IamModule {}
