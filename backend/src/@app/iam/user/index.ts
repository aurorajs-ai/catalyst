/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/user.module.yaml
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
import { IamCreateUserService } from './application/create/iam-create-user.service.js';
import { IamCreateUsersService } from './application/create/iam-create-users.service.js';
import { IamDeleteUserByIdService } from './application/delete/iam-delete-user-by-id.service.js';
import { IamFindUserByIdService } from './application/find/iam-find-user-by-id.service.js';
/* #region customizations */
import { IamFindUserByUsernamePasswordService } from './application/find/iam-find-user-by-username-password.service.js';
import { IamSendPasswordResetEmailService } from './application/forgot-password/iam-send-password-reset-email.service.js';
import { IamPasswordResetMail } from './application/mails/iam-password-reset.mail.js';
import { IamTwoFactorService } from './application/two-factor/iam-two-factor.service.js';
/* #endregion customizations */
import { IamUpdateUserByIdService } from './application/update/iam-update-user-by-id.service.js';

// 4 - import handlers
import { IamCreateUserHandler } from './application/create/iam-create-user.handler.js';
import { IamDeleteUserByIdHandler } from './application/delete/iam-delete-user-by-id.handler.js';
import { IamFindUserByIdHandler } from './application/find/iam-find-user-by-id.handler.js';
import { IamForgotPasswordUserHandler } from './application/forgot-password/iam-forgot-password-user.handler.js';
import { IamResetPasswordUserHandler } from './application/reset-password/iam-reset-password-user.handler.js';
import { IamUpdateUserByIdHandler } from './application/update/iam-update-user-by-id.handler.js';

// 5 - export services
export type { IamTwoFactorOperationResult } from './application/two-factor/iam-two-factor.service.js';
export {
  IamCreateUserService,
  IamCreateUsersService,
  IamDeleteUserByIdService,
  IamFindUserByIdService,

  /* #region customizations */
  IamFindUserByUsernamePasswordService,
  IamPasswordResetMail,
  /* #endregion customizations */
  IamSendPasswordResetEmailService,
  IamTwoFactorService,
  IamUpdateUserByIdService,
};

// 6 - export handlers
export {
  IamCreateUserHandler,
  IamDeleteUserByIdHandler,
  IamFindUserByIdHandler,
  IamForgotPasswordUserHandler,
  IamResetPasswordUserHandler,
  IamUpdateUserByIdHandler,
};

export const IamUserHandlers = [
  IamCreateUserHandler,
  IamFindUserByIdHandler,
  IamUpdateUserByIdHandler,
  IamDeleteUserByIdHandler,
  IamForgotPasswordUserHandler,
  IamResetPasswordUserHandler,
];

export const IamUserServices = [
  IamCreateUserService,
  IamCreateUsersService,
  IamFindUserByIdService,
  /* #region customizations */
  IamFindUserByUsernamePasswordService,
  IamPasswordResetMail,
  IamSendPasswordResetEmailService,
  IamTwoFactorService,
  /* #endregion customizations */
  IamUpdateUserByIdService,
  IamDeleteUserByIdService,
];
