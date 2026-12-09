/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/role-account.module.yaml
 */
// 1 - export domain
export * from './domain/index.js';

// 2 - export infrastructure
export { IamDrizzleRoleAccountRepository } from './infrastructure/drizzle/iam-drizzle-role-account.repository.js';
export { iamRoleAccountTable } from './infrastructure/drizzle/iam-drizzle-role-account.schema.js';

// 3 - import services
import { IamCreateRoleAccountService } from './application/create/iam-create-role-account.service.js';
import { IamFindRoleAccountByIdService } from './application/find/iam-find-role-account-by-id.service.js';

// 4 - import handlers
import { IamCreateRoleAccountHandler } from './application/create/iam-create-role-account.handler.js';
import { IamFindRoleAccountByIdHandler } from './application/find/iam-find-role-account-by-id.handler.js';

// 5 - export services
export { IamCreateRoleAccountService, IamFindRoleAccountByIdService };

// 6 - export handlers
export { IamCreateRoleAccountHandler, IamFindRoleAccountByIdHandler };

export const IamRoleAccountHandlers = [IamCreateRoleAccountHandler, IamFindRoleAccountByIdHandler];

export const IamRoleAccountServices = [IamCreateRoleAccountService, IamFindRoleAccountByIdService];
