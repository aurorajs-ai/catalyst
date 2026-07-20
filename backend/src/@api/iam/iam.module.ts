/**
 * @aurora-catalyst-generated
 * @source cliter/iam
 */
import { IamHandlers, IamRepositories, IamServices } from '@app/iam';
import { IamTagCustomFieldEntitySeeder } from '@app/iam/tag/infrastructure/services/iam-tag-custom-field-entity.seeder';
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
    // Manually maintained — pilot self-registration (design.md D5 amendment,
    // remodel-custom-field-group-association). Registers IamTag in tools'
    // curated custom-field entity registry through the cross-BC write port
    // on boot. Lives in @app/iam/tag/infrastructure/services (intra-BC), just
    // registered here alongside the other boot-time seeders.
    IamTagCustomFieldEntitySeeder,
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
