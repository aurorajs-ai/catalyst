/**
 * @aurora-catalyst-generated
 * @source cliter/iam/user.aurora.yaml
 */
// 1 - export DTOs
export { IamCreateUserDto } from './dto/iam-create-user.dto.js';
export { IamUpdateUserByIdDto } from './dto/iam-update-user-by-id.dto.js';
export { IamUpdateUsersDto } from './dto/iam-update-users.dto.js';
export { IamUserDto } from './dto/iam-user.dto.js';

// 2 - export controllers
export {
  IamCountUserController,
  IamDeleteUserByIdController,
  IamDeleteUsersController,
  IamFindUserByIdController,
  IamFindUserController,
  IamForgotPasswordUserController,
  IamGetUsersController,
  IamPaginateUsersController,
  IamResetPasswordUserController,
  IamUpdateUserByIdController,
  IamUpdateUsersController,
};

// 3 - export resolvers
export {
  IamCountUserResolver,
  IamDeleteUserByIdResolver,
  IamDeleteUsersResolver,
  IamFindUserByIdResolver,
  IamFindUserResolver,
  IamForgotPasswordUserResolver,
  IamGetUsersResolver,
  IamPaginateUsersResolver,
  IamResetPasswordUserResolver,
  IamUpdateUserByIdResolver,
  IamUpdateUsersResolver,
};

// 4 - import controllers
import { IamCountUserController } from './controllers/iam-count-user.controller.js';
import { IamDeleteUserByIdController } from './controllers/iam-delete-user-by-id.controller.js';
import { IamDeleteUsersController } from './controllers/iam-delete-users.controller.js';
import { IamFindUserByIdController } from './controllers/iam-find-user-by-id.controller.js';
import { IamFindUserController } from './controllers/iam-find-user.controller.js';
import { IamForgotPasswordUserController } from './controllers/iam-forgot-password-user.controller.js';
import { IamGetUsersController } from './controllers/iam-get-users.controller.js';
import { IamPaginateUsersController } from './controllers/iam-paginate-users.controller.js';
import { IamResetPasswordUserController } from './controllers/iam-reset-password-user.controller.js';
import { IamUpdateUserByIdController } from './controllers/iam-update-user-by-id.controller.js';
import { IamUpdateUsersController } from './controllers/iam-update-users.controller.js';

// 5 - import resolvers
import { IamCountUserResolver } from './resolvers/iam-count-user.resolver.js';
import { IamDeleteUserByIdResolver } from './resolvers/iam-delete-user-by-id.resolver.js';
import { IamDeleteUsersResolver } from './resolvers/iam-delete-users.resolver.js';
import { IamFindUserByIdResolver } from './resolvers/iam-find-user-by-id.resolver.js';
import { IamFindUserResolver } from './resolvers/iam-find-user.resolver.js';
import { IamForgotPasswordUserResolver } from './resolvers/iam-forgot-password-user.resolver.js';
import { IamGetUsersResolver } from './resolvers/iam-get-users.resolver.js';
import { IamPaginateUsersResolver } from './resolvers/iam-paginate-users.resolver.js';
import { IamResetPasswordUserResolver } from './resolvers/iam-reset-password-user.resolver.js';
import { IamUpdateUserByIdResolver } from './resolvers/iam-update-user-by-id.resolver.js';
import { IamUpdateUsersResolver } from './resolvers/iam-update-users.resolver.js';

export const IamUserApiControllers = [
  IamPaginateUsersController,
  IamGetUsersController,
  IamFindUserByIdController,
  IamFindUserController,
  IamUpdateUserByIdController,
  IamUpdateUsersController,
  IamDeleteUserByIdController,
  IamDeleteUsersController,
  IamCountUserController,
  IamForgotPasswordUserController,
  IamResetPasswordUserController,
];

export const IamUserApiResolvers = [
  IamPaginateUsersResolver,
  IamGetUsersResolver,
  IamFindUserByIdResolver,
  IamFindUserResolver,
  IamUpdateUserByIdResolver,
  IamUpdateUsersResolver,
  IamDeleteUserByIdResolver,
  IamDeleteUsersResolver,
  IamCountUserResolver,
  IamForgotPasswordUserResolver,
  IamResetPasswordUserResolver,
];
