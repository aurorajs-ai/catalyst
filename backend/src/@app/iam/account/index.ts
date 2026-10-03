/**
 * @aurora-catalyst-generated
 * @source cliter/iam/account.aurora.yaml
 */
// 1 - export domain
export * from './domain/index.js';

// 2 - export infrastructure
export type {
  IamCreateAccountPayload,
  IamUpdateAccountByIdPayload,
  IamUpdateAccountsPayload,
} from './application/iam-account.payload-types.js';
export { IamDrizzleAccountRepository } from './infrastructure/drizzle/iam-drizzle-account.repository.js';
export { iamAccountTable } from './infrastructure/drizzle/iam-drizzle-account.schema.js';

// 3 - import services (before their re-export: drizzle-kit's schema parser
//     rejects `export { X }` appearing before `import { X }`, even though ES
//     hoisting makes it legal — order matters for tooling, not for runtime)
import { IamCountAccountService } from './application/count/iam-count-account.service.js';
import { IamCreateAccountService } from './application/create/iam-create-account.service.js';
import { IamCreateAccountsService } from './application/create/iam-create-accounts.service.js';
import { IamDeleteAccountByIdService } from './application/delete/iam-delete-account-by-id.service.js';
import { IamDeleteAccountsService } from './application/delete/iam-delete-accounts.service.js';
import { IamFindAccountByIdService } from './application/find/iam-find-account-by-id.service.js';
import { IamFindAccountService } from './application/find/iam-find-account.service.js';
import { IamGetAccountsService } from './application/get/iam-get-accounts.service.js';
import { IamPaginateAccountsService } from './application/paginate/iam-paginate-accounts.service.js';
import { IamUpdateAccountByIdService } from './application/update/iam-update-account-by-id.service.js';
import { IamUpdateAccountsService } from './application/update/iam-update-accounts.service.js';

// 4 - import handlers
import { IamChangePasswordMeAccountHandler } from './application/change-password-me/iam-change-password-me-account.handler.js';
import { IamCheckUniqueEmailAccountHandler } from './application/check-unique-email/iam-check-unique-email-account.handler.js';
import { IamCheckUniqueUsernameAccountHandler } from './application/check-unique-username/iam-check-unique-username-account.handler.js';
import { IamCountAccountHandler } from './application/count/iam-count-account.handler.js';
import { IamCreateAccountHandler } from './application/create/iam-create-account.handler.js';
import { IamDeleteAccountByIdHandler } from './application/delete/iam-delete-account-by-id.handler.js';
import { IamDeleteAccountsHandler } from './application/delete/iam-delete-accounts.handler.js';
import { IamFindAccountByIdHandler } from './application/find/iam-find-account-by-id.handler.js';
import { IamFindAccountHandler } from './application/find/iam-find-account.handler.js';
import { IamGetAccountsHandler } from './application/get/iam-get-accounts.handler.js';
import { IamMeAvatarAccountHandler } from './application/me-avatar/iam-me-avatar-account.handler.js';
import { IamMeAccountHandler } from './application/me/iam-me-account.handler.js';
import { IamPaginateWithTenantConstraintAccountsHandler } from './application/paginate-with-tenant-constraint/iam-paginate-with-tenant-constraint-accounts.handler.js';
import { IamPaginateAccountsHandler } from './application/paginate/iam-paginate-accounts.handler.js';
import { IamUpdateMeAccountHandler } from './application/update-me/iam-update-me-account.handler.js';
import { IamUpdateAccountByIdHandler } from './application/update/iam-update-account-by-id.handler.js';
import { IamUpdateAccountsHandler } from './application/update/iam-update-accounts.handler.js';

// 5 - export services
export {
  IamCountAccountService,
  IamCreateAccountService,
  IamCreateAccountsService,
  IamDeleteAccountByIdService,
  IamDeleteAccountsService,
  IamFindAccountByIdService,
  IamFindAccountService,
  IamGetAccountsService,
  IamPaginateAccountsService,
  IamUpdateAccountByIdService,
  IamUpdateAccountsService,
};

// 6 - export handlers
export {
  IamChangePasswordMeAccountHandler,
  IamCheckUniqueEmailAccountHandler,
  IamCheckUniqueUsernameAccountHandler,
  IamCountAccountHandler,
  IamCreateAccountHandler,
  IamDeleteAccountByIdHandler,
  IamDeleteAccountsHandler,
  IamFindAccountByIdHandler,
  IamFindAccountHandler,
  IamGetAccountsHandler,
  IamMeAccountHandler,
  IamMeAvatarAccountHandler,
  IamPaginateAccountsHandler,
  IamPaginateWithTenantConstraintAccountsHandler,
  IamUpdateAccountByIdHandler,
  IamUpdateAccountsHandler,
  IamUpdateMeAccountHandler,
};

export const IamAccountHandlers = [
  IamCreateAccountHandler,
  IamPaginateAccountsHandler,
  IamCountAccountHandler,
  IamGetAccountsHandler,
  IamFindAccountByIdHandler,
  IamFindAccountHandler,
  IamUpdateAccountByIdHandler,
  IamUpdateAccountsHandler,
  IamDeleteAccountByIdHandler,
  IamDeleteAccountsHandler,
  IamMeAccountHandler,
  IamUpdateMeAccountHandler,
  IamChangePasswordMeAccountHandler,
  IamMeAvatarAccountHandler,
  IamCheckUniqueUsernameAccountHandler,
  IamCheckUniqueEmailAccountHandler,
  IamPaginateWithTenantConstraintAccountsHandler,
];

export const IamAccountServices = [
  IamCreateAccountService,
  IamCreateAccountsService,
  IamPaginateAccountsService,
  IamGetAccountsService,
  IamFindAccountService,
  IamFindAccountByIdService,
  IamCountAccountService,
  IamUpdateAccountByIdService,
  IamUpdateAccountsService,
  IamDeleteAccountByIdService,
  IamDeleteAccountsService,
];
