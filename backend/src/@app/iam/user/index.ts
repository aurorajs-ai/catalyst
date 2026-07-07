/**
 * @aurora-catalyst-generated
 * @source cliter/iam/user.aurora.yaml
 */
// 1 - export domain
export * from './domain';

// 2 - export infrastructure
export { IamDrizzleUserRepository } from './infrastructure/drizzle/iam-drizzle-user.repository';
export { iamUserTable } from './infrastructure/drizzle/iam-drizzle-user.schema';

// 3 - import services
import { IamCountUserService } from './application/count/iam-count-user.service';
import { IamCreateUserService } from './application/create/iam-create-user.service';
import { IamCreateUsersService } from './application/create/iam-create-users.service';
import { IamDeleteUserByIdService } from './application/delete/iam-delete-user-by-id.service';
import { IamDeleteUsersService } from './application/delete/iam-delete-users.service';
import { IamFindUserByIdService } from './application/find/iam-find-user-by-id.service';
/* #region customizations */
import { IamFindUserByUsernamePasswordService } from './application/find/iam-find-user-by-username-password.service';
/* #endregion customizations */
import { IamFindUserService } from './application/find/iam-find-user.service';
import { IamGetUsersService } from './application/get/iam-get-users.service';
import { IamPaginateUsersService } from './application/paginate/iam-paginate-users.service';
import { IamUpdateUserByIdService } from './application/update/iam-update-user-by-id.service';
import { IamUpdateUsersService } from './application/update/iam-update-users.service';

// 4 - import handlers
import { IamCountUserHandler } from './application/count/iam-count-user.handler';
import { IamCreateUserHandler } from './application/create/iam-create-user.handler';
import { IamDeleteUserByIdHandler } from './application/delete/iam-delete-user-by-id.handler';
import { IamDeleteUsersHandler } from './application/delete/iam-delete-users.handler';
import { IamFindUserByIdHandler } from './application/find/iam-find-user-by-id.handler';
import { IamFindUserHandler } from './application/find/iam-find-user.handler';
import { IamForgotPasswordUserHandler } from './application/forgot-password/iam-forgot-password-user.handler';
import { IamGetUsersHandler } from './application/get/iam-get-users.handler';
import { IamPaginateUsersHandler } from './application/paginate/iam-paginate-users.handler';
import { IamResetPasswordUserHandler } from './application/reset-password/iam-reset-password-user.handler';
import { IamUpdateUserByIdHandler } from './application/update/iam-update-user-by-id.handler';
import { IamUpdateUsersHandler } from './application/update/iam-update-users.handler';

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
  /* #endregion customizations */
  IamCountUserService,
  IamUpdateUserByIdService,
  IamUpdateUsersService,
  IamDeleteUserByIdService,
  IamDeleteUsersService,
];
// 5 - export services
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

