/**
 * @aurora-catalyst-generated
 * @source cliter/iam/user.aurora.yaml
 */
// 1 - export domain
export * from './domain/index.js';

// 2 - export infrastructure
export type {
  IamCreateUserPayload,
  IamUpdateUserByIdPayload,
  IamUpdateUsersPayload,
} from './application/iam-user.payload-types.js';
export { IamDrizzleUserRepository } from './infrastructure/drizzle/iam-drizzle-user.repository.js';
export type {
  IamTwoFactorSnapshot,
  IamTwoFactorSummary,
} from './infrastructure/drizzle/iam-drizzle-user.repository.js';
export { iamUserTable } from './infrastructure/drizzle/iam-drizzle-user.schema.js';

// 3 - import services
import { IamCountUserService } from './application/count/iam-count-user.service.js';
import { IamCreateUserService } from './application/create/iam-create-user.service.js';
import { IamCreateUsersService } from './application/create/iam-create-users.service.js';
import { IamDeleteUserByIdService } from './application/delete/iam-delete-user-by-id.service.js';
import { IamDeleteUsersService } from './application/delete/iam-delete-users.service.js';
import { IamFindUserByIdService } from './application/find/iam-find-user-by-id.service.js';
/* #region customizations */
import { IamFindUserByUsernamePasswordService } from './application/find/iam-find-user-by-username-password.service.js';
import { IamSendPasswordResetEmailService } from './application/forgot-password/iam-send-password-reset-email.service.js';
import { IamTwoFactorService } from './application/two-factor/iam-two-factor.service.js';
/* #endregion customizations */
import { IamFindUserService } from './application/find/iam-find-user.service.js';
import { IamGetUsersService } from './application/get/iam-get-users.service.js';
import { IamPaginateUsersService } from './application/paginate/iam-paginate-users.service.js';
import { IamUpdateUserByIdService } from './application/update/iam-update-user-by-id.service.js';
import { IamUpdateUsersService } from './application/update/iam-update-users.service.js';

// 4 - import handlers
import { IamCountUserHandler } from './application/count/iam-count-user.handler.js';
import { IamCreateUserHandler } from './application/create/iam-create-user.handler.js';
import { IamDeleteUserByIdHandler } from './application/delete/iam-delete-user-by-id.handler.js';
import { IamDeleteUsersHandler } from './application/delete/iam-delete-users.handler.js';
import { IamFindUserByIdHandler } from './application/find/iam-find-user-by-id.handler.js';
import { IamFindUserHandler } from './application/find/iam-find-user.handler.js';
import { IamForgotPasswordUserHandler } from './application/forgot-password/iam-forgot-password-user.handler.js';
import { IamGetUsersHandler } from './application/get/iam-get-users.handler.js';
import { IamPaginateUsersHandler } from './application/paginate/iam-paginate-users.handler.js';
import { IamResetPasswordUserHandler } from './application/reset-password/iam-reset-password-user.handler.js';
import { IamUpdateUserByIdHandler } from './application/update/iam-update-user-by-id.handler.js';
import { IamUpdateUsersHandler } from './application/update/iam-update-users.handler.js';

// 5 - export services
export type { IamTwoFactorOperationResult } from './application/two-factor/iam-two-factor.service.js';
export {
  IamCountUserService,
  IamCreateUserService,
  IamCreateUsersService,
  IamDeleteUserByIdService,
  IamDeleteUsersService,
  IamFindUserByIdService,

  /* #region customizations */
  IamFindUserByUsernamePasswordService,
  /* #endregion customizations */
  IamFindUserService,
  IamGetUsersService,
  IamPaginateUsersService,
  IamSendPasswordResetEmailService,
  IamTwoFactorService,
  IamUpdateUserByIdService,
  IamUpdateUsersService,
};

// 6 - export handlers
export {
  IamCountUserHandler,
  IamCreateUserHandler,
  IamDeleteUserByIdHandler,
  IamDeleteUsersHandler,
  IamFindUserByIdHandler,
  IamFindUserHandler,
  IamForgotPasswordUserHandler,
  IamGetUsersHandler,
  IamPaginateUsersHandler,
  IamResetPasswordUserHandler,
  IamUpdateUserByIdHandler,
  IamUpdateUsersHandler,
};

export const IamUserHandlers = [
  IamCreateUserHandler,
  IamCountUserHandler,
  IamPaginateUsersHandler,
  IamGetUsersHandler,
  IamFindUserByIdHandler,
  IamFindUserHandler,
  IamUpdateUserByIdHandler,
  IamUpdateUsersHandler,
  IamDeleteUserByIdHandler,
  IamDeleteUsersHandler,
  IamForgotPasswordUserHandler,
  IamResetPasswordUserHandler,
];

export const IamUserServices = [
  IamCreateUserService,
  IamCreateUsersService,
  IamPaginateUsersService,
  IamGetUsersService,
  IamFindUserService,
  IamFindUserByIdService,
  /* #region customizations */
  IamFindUserByUsernamePasswordService,
  IamSendPasswordResetEmailService,
  IamTwoFactorService,
  /* #endregion customizations */
  IamCountUserService,
  IamUpdateUserByIdService,
  IamUpdateUsersService,
  IamDeleteUserByIdService,
  IamDeleteUsersService,
];
