import { IamAccountHandlers, IamAccountServices, IamDrizzleAccountRepository } from './account';
import {
  IamBoundedContextHandlers,
  IamBoundedContextServices,
  IamDrizzleBoundedContextRepository,
} from './bounded-context';
import {
  IamDrizzlePermissionRepository,
  IamPermissionHandlers,
  IamPermissionServices,
} from './permission';
import {
  IamDrizzlePermissionRoleRepository,
  IamPermissionRoleHandlers,
  IamPermissionRoleServices,
} from './permission-role';
import { IamDrizzleRoleRepository, IamRoleHandlers, IamRoleServices } from './role';
import {
  IamDrizzleRoleAccountRepository,
  IamRoleAccountHandlers,
  IamRoleAccountServices,
} from './role-account';
import {
  IamDrizzleTagCustomFieldValueRepository,
  IamDrizzleTagRepository,
  IamTagHandlers,
  IamTagServices,
} from './tag';
import { IamDrizzleTenantRepository, IamTenantHandlers, IamTenantServices } from './tenant';
import {
  IamDrizzleTenantAccountRepository,
  IamTenantAccountHandlers,
  IamTenantAccountServices,
} from './tenant-account';
import { IamDrizzleUserRepository, IamUserHandlers, IamUserServices } from './user';

/**
 * @aurora-catalyst-generated
 * @source cliter/iam
 */
export const IamHandlers = [
  ...IamTagHandlers,
  ...IamBoundedContextHandlers,
  ...IamPermissionHandlers,
  ...IamPermissionRoleHandlers,
  ...IamRoleHandlers,
  ...IamRoleAccountHandlers,
  ...IamAccountHandlers,
  ...IamTenantAccountHandlers,
  ...IamTenantHandlers,
  ...IamUserHandlers,
];
export const IamServices = [
  ...IamTagServices,
  ...IamBoundedContextServices,
  ...IamPermissionServices,
  ...IamPermissionRoleServices,
  ...IamRoleServices,
  ...IamRoleAccountServices,
  ...IamAccountServices,
  ...IamTenantAccountServices,
  ...IamTenantServices,
  ...IamUserServices,
];
export const IamRepositories = [
  IamDrizzleAccountRepository,
  IamDrizzleRoleAccountRepository,
  IamDrizzleTenantAccountRepository,
  IamDrizzleBoundedContextRepository,
  IamDrizzlePermissionRepository,
  IamDrizzlePermissionRoleRepository,
  IamDrizzleRoleRepository,
  IamDrizzleTagRepository,
  // MANUALLY WIRED (add-custom-fields) — hand-written repository, see task report.
  IamDrizzleTagCustomFieldValueRepository,
  IamDrizzleTenantRepository,
  IamDrizzleUserRepository,
];
