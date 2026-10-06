/**
 * @aurora-catalyst-generated
 * @source cliter/iam/account.aurora.yaml
 */
// 1 - export DTOs
export { IamAccountDto } from './dto/iam-account.dto.js';
export { IamActivateTwoFactorMeAccountDto } from './dto/iam-activate-two-factor-me-account.dto.js';
export { IamChangePasswordMeAccountDto } from './dto/iam-change-password-me-account.dto.js';
export { IamCreateAccountDto } from './dto/iam-create-account.dto.js';
export { IamDisableTwoFactorMeAccountDto } from './dto/iam-disable-two-factor-me-account.dto.js';
export { IamRegenerateTwoFactorRecoveryCodesMeAccountDto } from './dto/iam-regenerate-two-factor-recovery-codes-me-account.dto.js';
export { IamResetTwoFactorAccountDto } from './dto/iam-reset-two-factor-account.dto.js';
export {
  IamTwoFactorEnrollmentDto,
  IamTwoFactorRecoveryCodesDto,
  IamTwoFactorStatusDto,
} from './dto/iam-two-factor.dto.js';
export { IamUpdateAccountByIdDto } from './dto/iam-update-account-by-id.dto.js';
export { IamUpdateAccountsDto } from './dto/iam-update-accounts.dto.js';
export { IamUpdateMeAccountDto, IamUpdateMeUserDto } from './dto/iam-update-me-account.dto.js';

// 2 - export controllers
export {
  IamChangePasswordMeAccountController,
  IamCheckUniqueEmailAccountController,
  IamCheckUniqueUsernameAccountController,
  IamCountAccountController,
  IamCreateAccountController,
  IamDeleteAccountByIdController,
  IamDeleteAccountsController,
  IamDisableTwoFactorMeAccountController,
  IamEnrollTwoFactorMeAccountController,
  IamFindAccountByIdController,
  IamFindAccountController,
  IamGetAccountsController,
  IamMeAccountController,
  IamMeAvatarAccountController,
  IamMeTwoFactorAccountController,
  IamPaginateAccountsController,
  IamRegenerateTwoFactorRecoveryCodesMeAccountController,
  IamResetTwoFactorAccountController,
  IamUpdateAccountByIdController,
  IamUpdateAccountsController,
  IamUpdateMeAccountController,
};

// 3 - export resolvers
export {
  IamActivateTwoFactorMeAccountResolver,
  IamChangePasswordMeAccountResolver,
  IamCheckUniqueEmailAccountResolver,
  IamCheckUniqueUsernameAccountResolver,
  IamCountAccountResolver,
  IamCreateAccountResolver,
  IamDeleteAccountByIdResolver,
  IamDeleteAccountsResolver,
  IamDisableTwoFactorMeAccountResolver,
  IamEnrollTwoFactorMeAccountResolver,
  IamFindAccountByIdResolver,
  IamFindAccountResolver,
  IamGetAccountsResolver,
  IamMeAccountResolver,
  IamMeAvatarAccountResolver,
  IamMeTwoFactorAccountResolver,
  IamPaginateAccountsResolver,
  IamRegenerateTwoFactorRecoveryCodesMeAccountResolver,
  IamResetTwoFactorAccountResolver,
  IamUpdateAccountByIdResolver,
  IamUpdateAccountsResolver,
  IamUpdateMeAccountResolver,
};

// 4 - import controllers
import { IamActivateTwoFactorMeAccountController } from './controllers/iam-activate-two-factor-me-account.controller.js';
import { IamChangePasswordMeAccountController } from './controllers/iam-change-password-me-account.controller.js';
import { IamCheckUniqueEmailAccountController } from './controllers/iam-check-unique-email-account.controller.js';
import { IamCheckUniqueUsernameAccountController } from './controllers/iam-check-unique-username-account.controller.js';
import { IamCountAccountController } from './controllers/iam-count-account.controller.js';
import { IamCreateAccountController } from './controllers/iam-create-account.controller.js';
import { IamDeleteAccountByIdController } from './controllers/iam-delete-account-by-id.controller.js';
import { IamDeleteAccountsController } from './controllers/iam-delete-accounts.controller.js';
import { IamDisableTwoFactorMeAccountController } from './controllers/iam-disable-two-factor-me-account.controller.js';
import { IamEnrollTwoFactorMeAccountController } from './controllers/iam-enroll-two-factor-me-account.controller.js';
import { IamFindAccountByIdController } from './controllers/iam-find-account-by-id.controller.js';
import { IamFindAccountController } from './controllers/iam-find-account.controller.js';
import { IamGetAccountsController } from './controllers/iam-get-accounts.controller.js';
import { IamMeAccountController } from './controllers/iam-me-account.controller.js';
import { IamMeAvatarAccountController } from './controllers/iam-me-avatar-account.controller.js';
import { IamMeTwoFactorAccountController } from './controllers/iam-me-two-factor-account.controller.js';
import { IamPaginateAccountsController } from './controllers/iam-paginate-accounts.controller.js';
import { IamRegenerateTwoFactorRecoveryCodesMeAccountController } from './controllers/iam-regenerate-two-factor-recovery-codes-me-account.controller.js';
import { IamResetTwoFactorAccountController } from './controllers/iam-reset-two-factor-account.controller.js';
import { IamUpdateAccountByIdController } from './controllers/iam-update-account-by-id.controller.js';
import { IamUpdateAccountsController } from './controllers/iam-update-accounts.controller.js';
import { IamUpdateMeAccountController } from './controllers/iam-update-me-account.controller.js';

// 5 - import resolvers
import { IamActivateTwoFactorMeAccountResolver } from './resolvers/iam-activate-two-factor-me-account.resolver.js';
import { IamChangePasswordMeAccountResolver } from './resolvers/iam-change-password-me-account.resolver.js';
import { IamCheckUniqueEmailAccountResolver } from './resolvers/iam-check-unique-email-account.resolver.js';
import { IamCheckUniqueUsernameAccountResolver } from './resolvers/iam-check-unique-username-account.resolver.js';
import { IamCountAccountResolver } from './resolvers/iam-count-account.resolver.js';
import { IamCreateAccountResolver } from './resolvers/iam-create-account.resolver.js';
import { IamDeleteAccountByIdResolver } from './resolvers/iam-delete-account-by-id.resolver.js';
import { IamDeleteAccountsResolver } from './resolvers/iam-delete-accounts.resolver.js';
import { IamDisableTwoFactorMeAccountResolver } from './resolvers/iam-disable-two-factor-me-account.resolver.js';
import { IamEnrollTwoFactorMeAccountResolver } from './resolvers/iam-enroll-two-factor-me-account.resolver.js';
import { IamFindAccountByIdResolver } from './resolvers/iam-find-account-by-id.resolver.js';
import { IamFindAccountResolver } from './resolvers/iam-find-account.resolver.js';
import { IamGetAccountsResolver } from './resolvers/iam-get-accounts.resolver.js';
import { IamMeAccountResolver } from './resolvers/iam-me-account.resolver.js';
import { IamMeAvatarAccountResolver } from './resolvers/iam-me-avatar-account.resolver.js';
import { IamMeTwoFactorAccountResolver } from './resolvers/iam-me-two-factor-account.resolver.js';
import { IamPaginateAccountsResolver } from './resolvers/iam-paginate-accounts.resolver.js';
import { IamRegenerateTwoFactorRecoveryCodesMeAccountResolver } from './resolvers/iam-regenerate-two-factor-recovery-codes-me-account.resolver.js';
import { IamResetTwoFactorAccountResolver } from './resolvers/iam-reset-two-factor-account.resolver.js';
import { IamUpdateAccountByIdResolver } from './resolvers/iam-update-account-by-id.resolver.js';
import { IamUpdateAccountsResolver } from './resolvers/iam-update-accounts.resolver.js';
import { IamUpdateMeAccountResolver } from './resolvers/iam-update-me-account.resolver.js';

export const IamAccountApiControllers = [
  IamCreateAccountController,
  IamPaginateAccountsController,
  IamGetAccountsController,
  IamFindAccountByIdController,
  IamFindAccountController,
  IamUpdateAccountByIdController,
  IamUpdateAccountsController,
  IamDeleteAccountByIdController,
  IamDeleteAccountsController,
  IamCountAccountController,
  IamMeAccountController,
  IamUpdateMeAccountController,
  IamChangePasswordMeAccountController,
  IamMeAvatarAccountController,
  IamCheckUniqueUsernameAccountController,
  IamCheckUniqueEmailAccountController,
  IamMeTwoFactorAccountController,
  IamEnrollTwoFactorMeAccountController,
  IamActivateTwoFactorMeAccountController,
  IamDisableTwoFactorMeAccountController,
  IamRegenerateTwoFactorRecoveryCodesMeAccountController,
  IamResetTwoFactorAccountController,
];

export const IamAccountApiResolvers = [
  IamCreateAccountResolver,
  IamPaginateAccountsResolver,
  IamGetAccountsResolver,
  IamFindAccountByIdResolver,
  IamFindAccountResolver,
  IamUpdateAccountByIdResolver,
  IamUpdateAccountsResolver,
  IamDeleteAccountByIdResolver,
  IamDeleteAccountsResolver,
  IamCountAccountResolver,
  IamMeAccountResolver,
  IamUpdateMeAccountResolver,
  IamChangePasswordMeAccountResolver,
  IamMeAvatarAccountResolver,
  IamCheckUniqueUsernameAccountResolver,
  IamCheckUniqueEmailAccountResolver,
  IamMeTwoFactorAccountResolver,
  IamEnrollTwoFactorMeAccountResolver,
  IamActivateTwoFactorMeAccountResolver,
  IamDisableTwoFactorMeAccountResolver,
  IamRegenerateTwoFactorRecoveryCodesMeAccountResolver,
  IamResetTwoFactorAccountResolver,
];
