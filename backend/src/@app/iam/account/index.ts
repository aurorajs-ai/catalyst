/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/account.module.yaml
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
import { IamFindAccountByIdService } from './application/find/iam-find-account-by-id.service.js';
import { IamFindAccountService } from './application/find/iam-find-account.service.js';
import { IamGetAccountsService } from './application/get/iam-get-accounts.service.js';
import { IamPaginateAccountsService } from './application/paginate/iam-paginate-accounts.service.js';
import { IamUpdateAccountByIdService } from './application/update/iam-update-account-by-id.service.js';

// 4 - import handlers
import { IamActivateTwoFactorMeAccountHandler } from './application/activate-two-factor-me/iam-activate-two-factor-me-account.handler.js';
import { IamAddMeMetaItemsHandler } from './application/add-me-meta-items/iam-add-me-meta-items.handler.js';
import { IamChangePasswordMeAccountHandler } from './application/change-password-me/iam-change-password-me-account.handler.js';
import { IamCheckUniqueEmailAccountHandler } from './application/check-unique-email/iam-check-unique-email-account.handler.js';
import { IamCheckUniqueUsernameAccountHandler } from './application/check-unique-username/iam-check-unique-username-account.handler.js';
import { IamCountAccountHandler } from './application/count/iam-count-account.handler.js';
import { IamCreateAccountHandler } from './application/create/iam-create-account.handler.js';
import { IamDeleteAccountByIdHandler } from './application/delete/iam-delete-account-by-id.handler.js';
import { IamDisableTwoFactorMeAccountHandler } from './application/disable-two-factor-me/iam-disable-two-factor-me-account.handler.js';
import { IamEnrollTwoFactorMeAccountHandler } from './application/enroll-two-factor-me/iam-enroll-two-factor-me-account.handler.js';
import { IamFindAccountByIdHandler } from './application/find/iam-find-account-by-id.handler.js';
import { IamFindAccountHandler } from './application/find/iam-find-account.handler.js';
import { IamGetAccountsHandler } from './application/get/iam-get-accounts.handler.js';
import { IamMeAvatarAccountHandler } from './application/me-avatar/iam-me-avatar-account.handler.js';
import { IamMeTwoFactorAccountHandler } from './application/me-two-factor/iam-me-two-factor-account.handler.js';
import { IamMeAccountHandler } from './application/me/iam-me-account.handler.js';
import { IamPaginateAccountsHandler } from './application/paginate/iam-paginate-accounts.handler.js';
import { IamRegenerateTwoFactorRecoveryCodesMeAccountHandler } from './application/regenerate-two-factor-recovery-codes-me/iam-regenerate-two-factor-recovery-codes-me-account.handler.js';
import { IamRemoveMeMetaItemsHandler } from './application/remove-me-meta-items/iam-remove-me-meta-items.handler.js';
import { IamResetTwoFactorAccountHandler } from './application/reset-two-factor/iam-reset-two-factor-account.handler.js';
import { IamUpdateMeAccountHandler } from './application/update-me/iam-update-me-account.handler.js';
import { IamUpdateAccountByIdHandler } from './application/update/iam-update-account-by-id.handler.js';

// 5 - export services
export {
  IamCountAccountService,
  IamCreateAccountService,
  IamCreateAccountsService,
  IamDeleteAccountByIdService,
  IamFindAccountByIdService,
  IamFindAccountService,
  IamGetAccountsService,
  IamPaginateAccountsService,
  IamUpdateAccountByIdService,
};

/* #region AI customizations */
// Hand-written event subscriber, registered in the BC module providers (not in the generated arrays).
export { IamAddMeMetaItemsHandler } from './application/add-me-meta-items/iam-add-me-meta-items.handler.js';
export { IamRemoveMeMetaItemsHandler } from './application/remove-me-meta-items/iam-remove-me-meta-items.handler.js';
export { IamAccountUpdatedCacheInvalidatorSubscriber } from './application/update/subscribers/iam-account-updated-cache-invalidator.subscriber.js';
/* #endregion AI customizations */

// 6 - export handlers
export {
  IamActivateTwoFactorMeAccountHandler,
  IamChangePasswordMeAccountHandler,
  IamCheckUniqueEmailAccountHandler,
  IamCheckUniqueUsernameAccountHandler,
  IamCountAccountHandler,
  IamCreateAccountHandler,
  IamDeleteAccountByIdHandler,
  IamDisableTwoFactorMeAccountHandler,
  IamEnrollTwoFactorMeAccountHandler,
  IamFindAccountByIdHandler,
  IamFindAccountHandler,
  IamGetAccountsHandler,
  IamMeAccountHandler,
  IamMeAvatarAccountHandler,
  IamMeTwoFactorAccountHandler,
  IamPaginateAccountsHandler,
  IamRegenerateTwoFactorRecoveryCodesMeAccountHandler,
  IamResetTwoFactorAccountHandler,
  IamUpdateAccountByIdHandler,
  IamUpdateMeAccountHandler,
};

export const IamAccountHandlers = [
  IamAddMeMetaItemsHandler,
  IamRemoveMeMetaItemsHandler,
  IamCreateAccountHandler,
  IamPaginateAccountsHandler,
  IamCountAccountHandler,
  IamGetAccountsHandler,
  IamFindAccountByIdHandler,
  IamFindAccountHandler,
  IamUpdateAccountByIdHandler,
  IamDeleteAccountByIdHandler,
  IamMeAccountHandler,
  IamUpdateMeAccountHandler,
  IamChangePasswordMeAccountHandler,
  IamMeAvatarAccountHandler,
  IamCheckUniqueUsernameAccountHandler,
  IamCheckUniqueEmailAccountHandler,
  IamMeTwoFactorAccountHandler,
  IamEnrollTwoFactorMeAccountHandler,
  IamActivateTwoFactorMeAccountHandler,
  IamDisableTwoFactorMeAccountHandler,
  IamRegenerateTwoFactorRecoveryCodesMeAccountHandler,
  IamResetTwoFactorAccountHandler,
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
  IamDeleteAccountByIdService,
];
