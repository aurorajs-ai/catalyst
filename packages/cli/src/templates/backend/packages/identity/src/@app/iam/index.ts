import {
  IamAccountHandlers,
  IamAccountServices,
  IamDrizzleAccountRepository,
} from './account/index.js';
import {
  IamBoundedContextHandlers,
  IamBoundedContextServices,
  IamDrizzleBoundedContextRepository,
} from './bounded-context/index.js';
import {
  IamDrizzlePermissionRoleRepository,
  IamPermissionRoleHandlers,
  IamPermissionRoleServices,
} from './permission-role/index.js';
import {
  IamDrizzlePermissionRepository,
  IamPermissionHandlers,
  IamPermissionServices,
} from './permission/index.js';
import {
  IamDrizzleRoleAccountRepository,
  IamRoleAccountHandlers,
  IamRoleAccountServices,
} from './role-account/index.js';
import { IamDrizzleRoleRepository, IamRoleHandlers, IamRoleServices } from './role/index.js';
import { IamDrizzleTagRepository, IamTagHandlers, IamTagServices } from './tag/index.js';
import {
  IamDrizzleTenantAccountRepository,
  IamTenantAccountHandlers,
  IamTenantAccountServices,
} from './tenant-account/index.js';
import {
  IamDrizzleTenantRepository,
  IamTenantHandlers,
  IamTenantServices,
} from './tenant/index.js';
import { IamDrizzleUserRepository, IamUserHandlers, IamUserServices } from './user/index.js';

/**
 * @aurora-catalyst-generated
 * @source blueprint/iam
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
  IamDrizzleTenantRepository,
  IamDrizzleUserRepository,
];
